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

Run `migrations/001_create_hostelhub.sql` against the database using the
provider's SQL console or a trusted local MySQL client. Then run
`migrations/002_admin_and_staff_approval.sql` to add the administrator role and
staff application approval status. The second migration preserves existing
student and staff rows. Database provisioning and migrations are separate:
Vercel does not run SQL migrations during deployment.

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
| `DB_HOST` | MySQL provider's TLS hostname |
| `DB_PORT` | Provider's MySQL port, usually `3306` |
| `DB_USER` | App database username |
| `DB_PASSWORD` | App database password |
| `DB_NAME` | Database name |
| `DB_SSL` | `true` |
| `DB_POOL_SIZE` | `3` (default; increase only if needed and your database allows it) |
| `NEXT_PUBLIC_SITE_URL` | The deployed site's public HTTPS URL, for example `https://hostel.example.edu` |

Keep database credentials server-side: do not prefix them with `NEXT_PUBLIC_`.
Do not add `ADMIN_SETUP_SECRET` to Vercel; it is only used by the one-time
administrator setup command on an authorized workstation. After saving or changing
Vercel environment variables, redeploy so the new deployment receives them.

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

## Create the first administrator

Run this from a trusted workstation that has Node.js 24, project dependencies,
network access to the database, and the production `DB_*` values configured in
its local environment. Set a separate `ADMIN_SETUP_SECRET` in that workstation
environment, then run:

```bash
pnpm create:admin "Hostel Administrator" admin@example.edu
```

The script requires `ADMIN_SETUP_SECRET` to be set in the authorized terminal
and prompts for the new administrator password without echoing it. It refuses
to overwrite an existing account. Keep this secret and password out of source
control and Vercel client-visible settings.
After the first admin signs in at `/admin/login`, staff can apply publicly at
`/staff/register`; pending applicants cannot sign in until an admin approves
them in the admin dashboard.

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
