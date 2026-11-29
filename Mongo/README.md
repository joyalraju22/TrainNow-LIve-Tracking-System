# Train Backend (Mongo)

Minimal Express + Mongoose auth backend for Train app.

## Setup

1. Copy `.env.example` to `.env` and set `MONGO_URI` (use MongoDB Compass connection string), `JWT_SECRET`, and `PORT`.

2. Install dependencies and run:

```bash
cd Mongo
npm install
npm run dev # requires nodemon, or npm start
```

## Endpoints

- `POST /api/auth/register` — body: `{ username, email, password }` — returns `{ message, token, user }` on success.
- `POST /api/auth/login` — body: `{ username, password }` — returns `{ token, user }` on success.

## Notes
- Frontend should set `REACT_APP_API_URL` to the backend base (e.g. `http://localhost:5000`).
- CORS allows `FRONTEND_ORIGIN` (default `http://localhost:3000`).
- Passwords are hashed with `bcryptjs`; tokens signed with `jsonwebtoken`.
