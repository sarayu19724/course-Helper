# Course Helper

A shared course library built with Next.js, Express, and PostgreSQL. Everyone can browse shared courses and download materials. Log in to create courses, upload files, or add Drive/website links.

## Run locally

1. Configure `backend/.env` using `.env.example` with your PostgreSQL/Neon credentials and a long random `JWT_SECRET`.
2. In `backend`, install dependencies with `npm install`, run `node api/db/migrate.js`, then `node api/index.js`.
3. In `frontend`, install dependencies with `npm install`, copy `.env.example` to `.env.local`, and run `npm run dev`.
4. Open http://localhost:3000. The backend runs on port 5000.

If the npm shortcut fails on this Windows installation, use `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js"` in place of `npm`.

Next.js ignores the old `frontend/process.env` filename. Set `NEXT_PUBLIC_API_URL` in `.env.local` and restart the frontend after changes.

## Database migration

Run the migration again for this version. It is additive and repeatable: it adds email, course sharing, department/semester, resource contributors, and links. Existing courses remain private. Historical courses without an owner remain hidden until an administrator assigns the correct owner. The owner can explicitly turn on sharing in Edit course details. Turning sharing on exposes all resources in that course to everyone; turning it off hides them again.

No cloud schema changes are performed by editing source files. The app needs the migration before the new API can operate.

## Contributing

- Create a course with name, code, optional credits, department, semester, and description. New courses are shared by default; switch sharing off for a private course.
- The course opens after creation. Choose multiple files at once or add any number of named Drive/website links. Each upload is saved individually; earlier successes are retained if a later file fails.
- Direct uploads are limited to 3 MB each. Larger documents, videos, and folders can be shared through Drive links. There is no application count limit, but database capacity and hosting quotas still apply.
- Drive permissions are managed in Drive. Adding a link does not change sharing permissions.
- Logged-in users can contribute to any shared course. Course creators can edit/delete their course and moderate its resources. Contributors can delete their own resources. Other users cannot edit or delete them.
- Course files are stored in PostgreSQL and downloaded as attachments. Back up the database. Large deployments should move binary files to object storage and add quotas/moderation.

## Login

Signup accepts `@gmail.com` and `@iitk.ac.in` addresses, a username, and a new Course Helper password. Login accepts email or username. Existing username/password accounts continue to work. Email/password signup does not verify mailbox ownership and is not proof of college membership; browsing is intentionally public. Google sign-in is not included.

## Deployment and checks

Set `NEXT_PUBLIC_API_URL` to the HTTPS backend before building. Set `FRONTEND_URL` on the backend to the exact frontend origin (comma-separated origins supported). Configure PostgreSQL and `JWT_SECRET`, and run the migration before deploying both services.

- Backend: `node --test` covers public/private access, shared uploads, links, downloads, owner-only mutations, and email/username login using an in-memory database adapter. These tests do not replace a live database check.
- Frontend: `npm run lint` and `npm run build`.
