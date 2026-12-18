const Application = require('../models/Application');
const { STATUSES } = require('../models/Application');

// Only these fields can be set from the request body (prevents setting `user` etc.)
const FIELDS = ['company', 'role', 'status', 'location', 'jobUrl', 'appliedDate', 'followUpDate', 'notes'];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/applications?status=&search=&sort=newest|oldest|company
exports.list = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const rx = new RegExp(escapeRegex(String(req.query.search)), 'i');
      filter.$or = [{ company: rx }, { role: rx }];
    }
    const sorts = { newest: { appliedDate: -1 }, oldest: { appliedDate: 1 }, company: { company: 1 } };
    const sort = sorts[req.query.sort] || sorts.newest;

    const applications = await Application.find(filter).sort(sort);
    res.json({ count: applications.length, applications });
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/stats -> count per status
exports.stats = async (req, res, next) => {
  try {
    const rows = await Application.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const stats = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    rows.forEach((r) => { stats[r._id] = r.count; });
    res.json({ total: Object.values(stats).reduce((a, b) => a + b, 0), stats });
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/:id
exports.getOne = async (req, res, next) => {
  try {
    // filtering by user too means you can't read someone else's record
    const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!app) return res.status(404).json({ message: 'Application not found' });
    res.json({ application: app });
  } catch (err) {
    next(err);
  }
};

// POST /api/applications
exports.create = async (req, res, next) => {
  try {
    const app = await Application.create({ ...pick(req.body), user: req.user._id });
    res.status(201).json({ application: app });
  } catch (err) {
    next(err);
  }
};

// PUT /api/applications/:id
exports.update = async (req, res, next) => {
  try {
    const app = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pick(req.body),
      { new: true, runValidators: true }
    );
    if (!app) return res.status(404).json({ message: 'Application not found' });
    res.json({ application: app });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/applications/:id
exports.remove = async (req, res, next) => {
  try {
    const app = await Application.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!app) return res.status(404).json({ message: 'Application not found' });
    res.json({ message: 'Application deleted' });
  } catch (err) {
    next(err);
  }
};
