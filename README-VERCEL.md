# Deploy NSUK HostelHub to Vercel

The app is a Next.js 16 application with a separate MySQL database. Vercel runs
the web app and its server routes; it does not provide or start this MySQL
server. Create a hosted MySQL database with a TLS connection endpoint, then
connect it to Vercel with server-only environment variables.

## 1. Create the MySQL database

Choose a managed MySQL provider that accepts connections from Vercel Functions
over TLS. Create a production database and an application user with access to
that database. Keep the database in a region near the app's Vercel Function
region (`iad1`, set in `vercel.json`). If you use Preview deployments, create a
separate preview database so previews cannot change production data.

Create/select the `nsuk_hostelhub` database in TiDB Cloud first. In its SQL
Editor, select that database and run `migrations/001_create_hostelhub.sql`,
then `migrations/002_admin_and_staff_approval.sql`. Both migrations are safe to
rerun; the second preserves existing student and staff rows and resumes if a
previous attempt added only some schema objects. Database provisioning and
migrations are separate: Vercel does not run SQL migrations during deployment.

## 2. Import the project into Vercel

Push the repository to GitHub, GitLab, or Bitbucket, then import it from the
Vercel dashboard. Use the **Next.js** framework preset, the repository root as
the Root Directory, and `pnpm build` as the Build Command. Vercel detects the
existing `pnpm-lock.yaml` for installation. Select Node.js **24.x** under
Project Settings → Build and Deployment; the `package.json` engine requires
Node 24.22.3 or newer within the 24.x line.

## 3. Add environment variables

In Vercel, open Project → Settings → Environment Variables. Add these variables
to Production, and add the corresponding values to Preview and Development if
you use those environments:

| Name | Value |
| --- | --- |
| `DB_HOST` or `TIDB_HOST` | MySQL provider's TLS hostname |
| `DB_PORT` or `TIDB_PORT` | Provider's MySQL port (`4000` for TiDB Cloud) |
| `DB_USER` or `TIDB_USER` | App database username |
| `DB_PASSWORD` or `TIDB_PASSWORD` | App database password |
| `DB_NAME` or `TIDB_DATABASE` | Database name |
| `DB_SSL` | `true` |
| `DB_POOL_SIZE` | `3` (default; increase only if needed and your database allows it) |
| `NEXT_PUBLIC_SITE_URL` | The deployed site's public HTTPS URL, for example `https://hostel.example.edu` |
| `ADMIN_SETUP_SECRET` | Temporary random secret, at least 32 characters, used only to create the first hosted administrator |

The app accepts either variable prefix, so the existing TiDB variables shown in
Vercel can stay as `TIDB_*`. Keep database credentials server-side: do not
prefix them with `NEXT_PUBLIC_`.
After saving or changing Vercel environment variables, redeploy so the new
deployment receives them. Remove `ADMIN_SETUP_SECRET` and redeploy again after
the first administrator has been created.

## 4. Check the deployment

After the deployment is ready, open `/api/health`. A configured database with
the migration applied returns `{"status":"ok","database":"connected"}`.
The endpoint returns a non-200 status and a safe diagnostic if configuration,
connectivity, or schema is missing. Check Vercel Function logs for connection
errors; never put secrets in logs or chat.

Before inviting users, test student registration and login, public staff
application, admin approval/rejection, staff login, complaint submission, and
staff complaint updates against the deployed site. Verify database backups and
retention in the database provider.

## Create the first hosted administrator

Generate a random secret of at least 32 characters with `openssl rand -hex 32`
and add it as `ADMIN_SETUP_SECRET` in the Vercel Production environment. Deploy
the app, open `https://<your-site>/admin/setup`, enter that secret, and create
the administrator account. The setup can be completed only once. Remove
`ADMIN_SETUP_SECRET` from Vercel and redeploy after setup. Administrators then
sign in at `/admin/login`; staff can apply publicly at `/staff/register`, and
pending applicants cannot sign in until an admin approves them.

## Local development

Copy `.env.example` to `.env.local`, fill in development database credentials,
and run the migration against that development database. Then start the app
with `pnpm dev`. Do not point local development or Preview deployments at the
production database.

## Deployment boundaries

- Authentication and complaints use the MySQL schema in `migrations/`.
- Accommodation allocation and the Payload Admin workflow are not part of this
  SQL-backed deployment. The separate SQL-backed `/admin` portal is used only
  to approve staff access applications.
- The database is external to Vercel and must remain available independently
  for app login and complaint routes to work.
- The app opens a small MySQL pool per warm server process. Confirm your chosen
  database can handle the total connections as Vercel scales; use the provider's
  compatible connection pooling option if needed.
