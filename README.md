# Course Helper

A private course library built with Next.js, Express, and PostgreSQL. Create an account, save course details, and upload or download materials after logging in. Every course and file belongs to its creator.

## Local setup

1. Install Node.js and PostgreSQL. Create a database named `course_helper`.
2. In `backend`, run `npm install`, copy `.env.example` to `.env`, and supply your database credentials and a long random `JWT_SECRET`. Use `DATABASE_SSL=false` for local PostgreSQL; use verified TLS for a hosted database. `DATABASE_URL` is also supported.
3. In `backend`, run `npm run migrate`, then `npm start` (port 5000).
4. In `frontend`, run `npm install`, copy `.env.example` to `.env.local`, then run `npm run dev` (port 3000).
5. Visit http://localhost:3000, create an account, log in, and add a course. Open the course to upload files. Refresh or log out and back in to retrieve them.

Next.js does not load the old `frontend/process.env` filename. Use `.env.local`, and restart the frontend after changing its API URL.

## Existing installations

Run the migration against your existing database before running this version. It adds ownership and file storage without deleting existing courses. Old courses have no owner and remain hidden; an administrator must explicitly assign their `user_id` to the correct account. Do not assign all historical courses to every user.

## Deployment

Set `NEXT_PUBLIC_API_URL` to the public HTTPS backend URL before building the frontend. Set backend `FRONTEND_URL` to your exact frontend origin (comma-separated origins supported), configure PostgreSQL and `JWT_SECRET`, and run the migration once. Deploy both services. Local source changes do not update an existing deployment.

Files are stored persistently in PostgreSQL, limited to 3 MB each, and delivered as authenticated downloads. This is suitable for small notes and assignments. Large videos or growing libraries need private object storage and account storage quotas. Back up PostgreSQL to protect course details and files together.

## Checks

- `cd backend` then `npm test`: API regression tests, including authentication, ownership, validation, and file round trips using a test database adapter.
- `cd frontend` then `npm run lint` and `npm run build`.
