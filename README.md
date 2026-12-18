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

## Tech stack

| Layer | Technology |
|-------|------------|
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express, express-validator, JWT, bcryptjs, helmet, cors, morgan |
| Frontend | React 19 (Vite), React Router, Axios, plain CSS |
| Testing | Jest and Supertest (with mongodb-memory-server) |

## Architecture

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

**Request flow:** React component → Axios (adds JWT) → Express route → validation middleware → auth middleware → controller → Mongoose → MongoDB. Errors fall through to a central error handler that returns consistent JSON.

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

**Prerequisites:** Node.js 18+ and a MongoDB instance (local install or a free MongoDB Atlas cluster).

```bash
git clone <your-repo-url>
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
MONGODB_URI=mongodb://127.0.0.1:27017/internship-tracker
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

## Running the application

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server && npm run dev

# Terminal 2: React app on http://localhost:5173
cd client && npm run dev
```

Open http://localhost:5173, create an account and add your first application. The Vite dev server proxies `/api` to the backend.

## Running the tests

```bash
cd server
npm test
```

The tests use `mongodb-memory-server`, which downloads a MongoDB binary the first time it runs (needs internet). To use an existing database instead:

```bash
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/internship-tracker-test npm test
```

The test database is dropped at the end of the run, so use a throwaway database name.

**What is covered:** registration (including password hashing), duplicate emails, validation errors, login success/failure, protected routes, creating/listing/updating/deleting applications, filters and search, stats, per-user data isolation, malformed ids and unknown routes.

## Screenshots

> TODO: add screenshots or a short demo link here (login page, dashboard, add/edit modal).
>
> `![Dashboard](docs/dashboard.png)`

## AI development experience: Code0

> TODO (write this yourself after using Code0): a short paragraph on how you used the Code0 VS Code extension during this project, what it was good at, where it was wrong or needed correction, and how you checked its output.

### Code0 tasks

> Fill in 3 to 5 real activities. Keep each one honest and specific. Suggested format:

**1. TODO: task name (e.g. "Debugging the status filter")**
- *What I asked Code0:*
- *How it helped:*
- *What I verified myself:* (tests I ran, manual checks, docs I read)
- *Outcome:*

**2. TODO**
- *What I asked Code0:*
- *How it helped:*
- *What I verified myself:*
- *Outcome:*

**3. TODO**
- *What I asked Code0:*
- *How it helped:*
- *What I verified myself:*
- *Outcome:*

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
- No password reset or email verification.
- Follow-up reminders are visual only; no email or push notifications.
- Frontend has no automated tests; only the API is covered by tests.
- No rate limiting on the auth endpoints.
- Dates are handled in UTC, so a date can appear shifted by a day in some time zones.
