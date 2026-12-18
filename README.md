# Internship Tracker

A full-stack MERN app that helps students keep track of internship applications in one place: where they applied, what stage each application is at, and when to follow up.

## The problem it solves

When you apply to many internships, details end up scattered across emails, spreadsheets and bookmarks. It is easy to forget a follow-up or lose the link to a posting. Internship Tracker gives each user a private dashboard to log applications, move them through stages, and see at a glance what needs attention.

## Features

- **Authentication**: register and log in with email and password (bcrypt-hashed passwords, JWT sessions).
- **Full CRUD** on applications: company, role, status, location, job URL, applied date, follow-up date, notes.
- **Status pipeline**: Wishlist, Applied, Interview, Offer, Rejected. Change status straight from the card.
- **Dashboard stats**: counts per status. Click a stat to filter by it.
- **Search, filter and sort**: search by company or role, filter by status, sort by date or company.
- **Follow-up reminders**: cards are highlighted when a follow-up date is due on an open application.
- **Validation and error handling** on both client and server, with clear messages.
- **Data isolation**: every query is scoped to the logged-in user, so nobody can read or edit someone else's applications.

## Screenshots

![Dashboard](docs/dashboard.png)

![Add application form](docs/form.png)

## Technologies used

| Layer | Technology |
|-------|------------|
| Database | MongoDB (Atlas) with Mongoose |
| Backend | Node.js, Express, express-validator, JWT, bcryptjs, helmet, cors, morgan |
| Frontend | React 19 (Vite), React Router, Axios, plain CSS |
| Testing | Jest and Supertest |

## Application architecture

```
internship-tracker/
├── server/
│   ├── src/
│   │   ├── config/db.js            # MongoDB connection
│   │   ├── models/                 # User, Application (Mongoose schemas)
│   │   ├── middleware/             # auth (JWT), validate, errorHandler
│   │   ├── controllers/            # request handling / business logic
│   │   ├── routes/                 # URL map + validation rules
│   │   ├── app.js                  # Express app (exported for tests)
│   │   └── server.js               # entry point: connect DB, start listening
│   └── tests/api.test.js           # API + database tests
└── client/
    └── src/
        ├── api/client.js           # Axios instance, token storage, error helper
        ├── context/AuthContext.jsx # login state shared across the app
        ├── pages/                  # AuthPage (login/register), Dashboard
        └── components/             # ApplicationCard, ApplicationForm
```

**Request flow:** React component, then Axios (adds the JWT), then an Express route, then validation middleware, then auth middleware, then the controller, then Mongoose and MongoDB. Errors fall through to a central error handler that returns consistent JSON.

### API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account, returns token |
| POST | `/api/auth/login` | Log in, returns token |
| GET | `/api/auth/me` | Current user (auth required) |
| GET | `/api/applications` | List (query: `status`, `search`, `sort`) |
| GET | `/api/applications/stats` | Count per status |
| POST | `/api/applications` | Create |
| GET | `/api/applications/:id` | Read one |
| PUT | `/api/applications/:id` | Update (partial allowed) |
| DELETE | `/api/applications/:id` | Delete |

All `/api/applications` routes require `Authorization: Bearer <token>`.

## Setup and installation

**Prerequisites:** Node.js 20.19 or newer, Git, and a MongoDB database (a free MongoDB Atlas cluster works well).

```bash
git clone https://github.com/muneebkhan1403-blip/internship-tracker.git
cd internship-tracker

# Backend
cd server
npm install
cp .env.example .env     # then edit .env (see below)

# Frontend
cd ../client
npm install
```

`server/.env`:

```
PORT=5000
MONGODB_URI=<your MongoDB connection string, ending in /internship-tracker>
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

If you use MongoDB Atlas, add your IP address under Network Access so the server can connect.

## Running the application

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173, create an account and add your first application. The Vite dev server proxies `/api` to the backend. Opening http://localhost:5000 in a browser shows "Route not found", which is expected: that port is the API only.

## Running the tests

The tests need a MongoDB database. Use a **separate test database** (the tests wipe it when they finish).

PowerShell:

```powershell
cd server
$env:MONGODB_URI_TEST="mongodb+srv://USER:PASSWORD@YOUR-CLUSTER.mongodb.net/internship-tracker-test"
npm test
```

macOS / Linux:

```bash
cd server
MONGODB_URI_TEST="mongodb://127.0.0.1:27017/internship-tracker-test" npm test
```

**Covered (19 tests):** registration (including password hashing), duplicate emails, validation errors, login success and failure, protected routes, creating, listing, updating and deleting applications, filters and search, stats, per-user data isolation, invalid status on update, malformed ids and unknown routes.

## AI development experience: Code0

I used the Code0 VS Code extension (with GitHub Copilot CLI) to understand, review and extend the project. The initial project scaffold was generated with another AI assistant. I then set it up, ran it, debugged it, tested it against a real MongoDB Atlas database, and used Code0 for the activities below. Where Code0's answers were incomplete, I checked them against the code and by running the app and the tests.

### Code0 tasks

**1. Understanding the auth middleware**
- *What I asked Code0:* To explain server/src/middleware/auth.js line by line.
- *How it helped:* It walked through the JWT flow: reading the Bearer token, verifying it, loading the user, and attaching it to req.user.
- *What I verified myself:* I compared the explanation with the code. I noticed the catch block returns 401 for every error, including database errors, which is a small design limitation.
- *Outcome:* I can explain how protected routes work.

**2. Debugging "next is not a function" on registration**
- *What I asked Code0:* Why this error appears in a Mongoose pre('save') hook written as async function (next).
- *How it helped:* It explained that async hooks finish through their returned promise instead of a next() callback.
- *What I verified myself:* I hit the error in the browser when registering, removed the next parameter in User.js, and registration worked. The API tests also passed afterward.
- *Outcome:* Registration and login work.

**3. Security review of the applications controller**
- *What I asked Code0:* To review applicationController.js for bugs or security problems.
- *How it helped:* It confirmed queries are scoped to the logged-in user, fields are whitelisted and search input is regex-escaped. It flagged that the list endpoint has no pagination.
- *What I verified myself:* I compared each point with the code. The tests for per-user data isolation pass.
- *Outcome:* No security bugs found. Pagination is listed under known limitations.

**4. Adding a regression test**
- *What I asked Code0:* To add a test that updating an application with an invalid status returns 400 and leaves the record unchanged. It first suggested a pagination test, but pagination does not exist yet, so I asked for a test that fits the current API.
- *How it helped:* It planned and added the test to api.test.js.
- *What I verified myself:* Code0's own test run timed out because it had no test database configured. I ran the full suite myself against my test database and all 19 tests passed.
- *Outcome:* Test count went from 18 to 19, all passing.

## Design decisions

- **JWT in an `Authorization` header**, stored in `localStorage` on the client. Simple to implement and reason about.
- **`select: false` on the password field**, so the hash never leaks in normal queries.
- **Ownership is enforced in the query** (`{ _id, user }`), so another user's record simply returns 404.
- **Whitelisting fields** in the controller (`pick`) so clients cannot set fields such as `user`.
- **Regex escaping in search** so user input cannot break or abuse the query.
- **`app.js` separate from `server.js`** so tests can import the app without opening a port.

## Known limitations

- JWT is kept in `localStorage`, which is exposed if the site has an XSS bug. A production app might use httpOnly cookies and refresh tokens.
- No pagination: the list endpoint returns all of a user's applications.
- The auth middleware returns 401 for every error, including database failures.
- No password reset or email verification.
- Follow-up reminders are visual only; no email or push notifications.
- The frontend has no automated tests; only the API is covered by tests.
- No rate limiting on the auth endpoints.
- Dates are handled in UTC, so a date can appear shifted by a day in some time zones.