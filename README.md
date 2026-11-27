# NSUK HostelHub

NSUK HostelHub is a Next.js 16 and React 19 student portal for account access
and hostel complaint reporting, with a staff portal for reviewing and updating
complaints. Student accounts, sessions, and complaints are stored in MySQL.

## Run locally

1. Create a development MySQL database and copy `.env.example` to `.env.local`.
2. Set the database values in `.env.local` and apply
   `migrations/001_create_hostelhub.sql` to that database.
3. Install dependencies with `pnpm install` and start the app with `pnpm dev`.
4. Check `http://localhost:3000/api/health` for database status.

## Student, staff, and administrator access

- Students create accounts at `/register` and sign in at `/login`.
- Staff apply publicly at `/staff/register`; each application is inactive until
  an administrator approves it. Approved staff sign in at `/staff/login` and
  manage complaints from `/staff` and `/staff/complaints`.
- Administrators sign in at `/admin/login` and approve or reject applications
  from `/admin`. This is separate from the Payload admin workflow, which is not
  part of this SQL-backed deployment.
- To create the first administrator, apply both SQL migrations, set the database
  environment and a random 32+ character `ADMIN_SETUP_SECRET` in a trusted
  interactive terminal, then run `pnpm create:admin "Hostel Administrator"
  admin@example.edu`. The script prompts for the new admin password without
  displaying it.

## Deploy

See [README-VERCEL.md](README-VERCEL.md) for hosted MySQL setup, Vercel
environment variables, schema migration, and production verification. Vercel
hosts the Next.js application; MySQL must be provisioned separately.

## API routes

- `POST /api/auth/register` — student registration
- `POST /api/auth/login` — student or staff login
- `GET /api/auth/me` — current session
- `POST /api/auth/logout` — end the current session
- `GET|POST /api/student/complaints` — list the student's complaints or submit one
- `GET|PATCH /api/staff/complaints` — staff complaint queue and updates
- `GET /api/health` — database and schema status

## Current scope

The active SQL schema covers users, sessions, complaints, and complaint
updates, staff applications, and administrator approvals. The earlier Payload
accommodation allocation and Payload Admin workflows are not included in this
deployment. Password recovery and external email/SMS notifications are not
configured.
