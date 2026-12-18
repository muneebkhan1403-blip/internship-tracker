process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');

let memoryServer;

beforeAll(async () => {
  // Use a real MongoDB if MONGODB_URI_TEST is set, otherwise spin up an in-memory one
  let uri = process.env.MONGODB_URI_TEST;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});

afterEach(async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

const register = (overrides = {}) =>
  request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email: 'test@example.com', password: 'secret123', ...overrides });

const authedUser = async (overrides) => {
  const res = await register(overrides);
  return res.body.token;
};

describe('Auth', () => {
  test('registers a user and returns a token without the password', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toEqual(expect.objectContaining({ email: 'test@example.com' }));
    expect(res.body.user.password).toBeUndefined();
  });

  test('stores a hashed password, not plain text', async () => {
    await register();
    const User = require('../src/models/User');
    const user = await User.findOne({ email: 'test@example.com' }).select('+password');
    expect(user.password).not.toBe('secret123');
    expect(user.password).toMatch(/^\$2[aby]\$/);
  });

  test('rejects duplicate email with 409', async () => {
    await register();
    const res = await register();
    expect(res.status).toBe(409);
  });

  test('rejects invalid email and short password with 400', async () => {
    const res = await register({ email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('logs in with correct credentials', async () => {
    await register();
    const res = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rejects wrong password with 401', async () => {
    await register();
    const res = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  test('/me requires a token and returns the user with one', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const token = await authedUser();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@example.com');
  });
});

describe('Applications', () => {
  const sample = { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'Applied' };
  const create = (token, body = sample) =>
    request(app).post('/api/applications').set('Authorization', `Bearer ${token}`).send(body);

  test('requires authentication', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });

  test('creates an application and persists it in the database', async () => {
    const token = await authedUser();
    const res = await create(token);
    expect(res.status).toBe(201);
    expect(res.body.application.company).toBe('Frigga Cloud');

    const Application = require('../src/models/Application');
    expect(await Application.countDocuments()).toBe(1);
  });

  test('validates required fields, status and URL', async () => {
    const token = await authedUser();
    const missing = await create(token, { status: 'Applied' });
    expect(missing.status).toBe(400);
    const badStatus = await create(token, { ...sample, status: 'Hired' });
    expect(badStatus.status).toBe(400);
    const badUrl = await create(token, { ...sample, jobUrl: 'not a url' });
    expect(badUrl.status).toBe(400);
  });

  test('lists only the current user\'s applications', async () => {
    const tokenA = await authedUser();
    const tokenB = await authedUser({ email: 'other@example.com' });
    await create(tokenA);
    await create(tokenB, { company: 'Other Co', role: 'Dev' });

    const res = await request(app).get('/api/applications').set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.count).toBe(1);
    expect(res.body.applications[0].company).toBe('Frigga Cloud');
  });

  test('filters by status and searches by company/role', async () => {
    const token = await authedUser();
    await create(token);
    await create(token, { company: 'Acme', role: 'Backend Intern', status: 'Interview' });

    const byStatus = await request(app).get('/api/applications?status=Interview').set('Authorization', `Bearer ${token}`);
    expect(byStatus.body.count).toBe(1);
    expect(byStatus.body.applications[0].company).toBe('Acme');

    const bySearch = await request(app).get('/api/applications?search=frigga').set('Authorization', `Bearer ${token}`);
    expect(bySearch.body.count).toBe(1);

    // regex special characters must not crash the search
    const weird = await request(app).get('/api/applications?search=(').set('Authorization', `Bearer ${token}`);
    expect(weird.status).toBe(200);
  });

  test('updates an application (partial update)', async () => {
    const token = await authedUser();
    const { body } = await create(token);
    const res = await request(app)
      .put(`/api/applications/${body.application._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Offer' });
    expect(res.status).toBe(200);
    expect(res.body.application.status).toBe('Offer');
    expect(res.body.application.company).toBe('Frigga Cloud'); // unchanged
  });

  test('rejects an invalid status update without changing the application', async () => {
    const token = await authedUser();
    const { body } = await create(token);
    const id = body.application._id;

    const res = await request(app)
      .put(`/api/applications/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Hired' });
    expect(res.status).toBe(400);

    const unchanged = await request(app)
      .get(`/api/applications/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(unchanged.body.application.status).toBe('Applied');
  });

  test('cannot read, update or delete another user\'s application', async () => {
    const tokenA = await authedUser();
    const tokenB = await authedUser({ email: 'other@example.com' });
    const { body } = await create(tokenA);
    const id = body.application._id;

    const get = await request(app).get(`/api/applications/${id}`).set('Authorization', `Bearer ${tokenB}`);
    const put = await request(app).put(`/api/applications/${id}`).set('Authorization', `Bearer ${tokenB}`).send({ status: 'Offer' });
    const del = await request(app).delete(`/api/applications/${id}`).set('Authorization', `Bearer ${tokenB}`);
    expect([get.status, put.status, del.status]).toEqual([404, 404, 404]);
  });

  test('deletes an application', async () => {
    const token = await authedUser();
    const { body } = await create(token);
    const res = await request(app).delete(`/api/applications/${body.application._id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const Application = require('../src/models/Application');
    expect(await Application.countDocuments()).toBe(0);
  });

  test('returns 400 for a malformed id', async () => {
    const token = await authedUser();
    const res = await request(app).get('/api/applications/123').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  test('returns stats per status', async () => {
    const token = await authedUser();
    await create(token);
    await create(token, { ...sample, status: 'Offer' });
    const res = await request(app).get('/api/applications/stats').set('Authorization', `Bearer ${token}`);
    expect(res.body.total).toBe(2);
    expect(res.body.stats).toEqual(expect.objectContaining({ Applied: 1, Offer: 1, Rejected: 0 }));
  });
});

describe('General', () => {
  test('unknown routes return 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/not found/i);
  });
});
