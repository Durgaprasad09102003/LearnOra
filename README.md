# Learnora

Learn. Build. Grow.

Next.js App Router, React, strict TypeScript, Tailwind CSS, Lucide, local Monaco, MDX, Mongoose and Zod. Six courses have 84 published lessons across 65 modules. This is an active curriculum. See CONTENT_PROGRESS.md for the actual coverage.

## Start here on Windows

The local project is D:\Learnora. Open PowerShell there. Use Node.js 22.20 or a compatible release, npm, Chrome for tests and MongoDB Community Server. Compass is a database client.

- With the D: MongoDB instance running, use `npm.cmd run dev`. Open http://localhost:3000. If that address is already serving Learnora, use the existing server. Next.js allows only one development server per project directory.
- After reboot, if port 27018 is free, `npm.cmd run local` starts MongoDB in .mongo/dev on loopback port 27018 and starts Next.js together. Open http://127.0.0.1:3000. This command expects MongoDB 8.0 under Program Files. Set the MONGOD_PATH shell variable for another installation. Stop with Ctrl+C.
- The Compass URI for this workspace is `mongodb://127.0.0.1:27018/learnora`. The default Windows service on 27017 uses a separate database. It previously refused index creation because C: had less than 500 MiB free. Ensure ample free space before using that service. Local development instances have no database authentication and should stay on a trusted machine.

## Assign courses

Registration grants no courses. Existing students without an allowedCourses array also start with no access. Administrators have all six courses.

1. Open /admin as an administrator, expand Student accounts and check the courses for the learner's email. Each checkbox saves immediately.
2. Alternatively, in MongoDB Compass open learnora, then learners. Find the learner by email. Edit allowedCourses as a BSON Array with one String per course. For example, use ["html", "react"]. Valid strings are html, css, javascript, react, nextjs and mern. Save the document.
3. Ask the learner to refresh /account or /courses. Remove a string to revoke a course or set the array to [] to revoke all. Saved progress is preserved. Previously loaded content and downloaded files remain on the device.

Library announcements are public. Other published entries require a course slug in category. Reassign older entries in the admin editor. General tools, reference sheets, standalone drills and challenges are public. Deploy the content directory and the generated .learnora-downloads directory alongside the server. Remove legacy public/downloads archives from previous deployments and purge any cached public copies.

## Fresh installation

1. `npm.cmd ci` restores the package lock dependencies. On non-Windows platforms use npm instead of npm.cmd.
2. `Copy-Item .env.example .env.local` creates server configuration. Skip this step if the file exists. Set MONGODB_URI to the URI of your database. A standard local service uses mongodb://127.0.0.1:27017/learnora. A hosted application needs its own reachable database.
3. `npm.cmd run dev` copies local Monaco assets and bundles the preview runtime before starting Next.js. Use /account to register. Use /practice for the exercises and /challenges for test cases.

## Environment

Next.js reads .env.local. Editing .env.example alone does not configure the running application. Restart after changes. Never commit credentials. Only MONGODB_URI is required for server accounts. No AI or paid curriculum APIs are used.

| Name | Purpose |
| --- | --- |
| MONGODB_URI | Server-only MongoDB connection with database name |
| APP_URL | Canonical site origin used for sitemap and email links. Use the exact browser origin including port for local use |
| SMTP_URL | Optional Nodemailer transport URL from your email provider. URL-encode credentials |
| MAIL_FROM | Sender address verified by your mail provider |
| CONTACT_EMAIL | Operator inbox for support requests |

Without SMTP the verification, forgot-password and support forms report that delivery is unavailable. Registering and using the learning features does not depend on email. Do not share passwords in chat.

## Accounts and content studio

The server stores salted scrypt password hashes and a digest of a seven-day cookie token. Logging in again replaces the prior session. Registration is available without verification. Import guest work from My account after signing in. The import fills missing entries and preserves the guest copy. Clear browser storage on shared devices. Wait for the saved confirmation. Concurrent tabs can overwrite work.

To create an administrator, first register an account that you control. Verify ownership and look up its exact learners document ID in Compass. From the trusted server directory run `node --env-file=.env.local scripts/admin.mjs your-email@example.com YOUR_DOCUMENT_ID` with both values replaced. This grants the role and invalidates that session. Sign in again, then open /admin. Never promote an account solely because the supplied email looks familiar.

Use the content studio for supplemental Markdown entries, ordered collections, draft preview, publication, announcements and student suspension. Published entries appear in /library. The course reader uses the independent repository curriculum. See docs/architecture.md for authoring.

## Projects and source downloads

The catalog includes 59 in-browser projects and 26 local full-stack workshops. Each workshop offers two ZIPs. See [docs/workshops.md](docs/workshops.md) for installation, architecture, port assignments, database isolation and limits. Browser lab ZIP exports include linked assets. React downloads include a Vite entry point and package manifest. Fifteen React Hooks lessons include optional Telugu summaries.

For the extracted-project integration tests install fixture dependencies once with `npm.cmd ci --prefix workshops`. The Node tests use those packages to run downloaded sources without repeatedly installing each ZIP.

## Checks

- `npm.cmd run lint` checks the main application, library, scripts and tests.
- `node scripts/inventory.mjs` regenerates the published lesson and project inventory from repository sources.

- `npm.cmd run check` runs TypeScript without emitting JavaScript.
- `npm.cmd run build` prepares assets and generates the production app, including lesson and project pages.
- `npm.cmd run test:local` starts a separate Windows MongoDB instance under .mongo/test on port 27187 and runs Playwright against the production build on port 3187. Keep both ports free. This is the recommended test command here.
- `npm.cmd test` runs the same browser tests with an existing MongoDB service on port 27017 using learnora_test. Use a disposable test database.
- `npm.cmd start` starts a built site. Stop an existing process using the same port first.

## Deployment checklist

Use a Node-capable host. Configure repository root, npm ci, npm run build and npm start. Set the production origin, database secret, sender and SMTP transport in host configuration. Preserve the original Host header behind TLS. For Atlas restrict network access and database permissions. Guest data belongs to its original browser origin. Static-only hosting cannot serve the authenticated APIs.

Review shared rate limiting, session policy, email delivery, database backups, sandbox resource limits, logs and privacy terms before public release. Test direct course URLs, sign-in and database writes on the target host. Verify provider limits and charges.

## Troubleshooting

- EADDRINUSE or another Next server detected means a server already occupies the port or project. Check that existing instance first.
- MongoDB index or connection errors require checking service availability, the configured port and disk space. Keep .mongo private.
- A missing editor usually indicates missing public/vendor assets. Restart through the npm scripts.
- A missing lesson needs matching module folder, ID and metadata. Rebuild after changing content.
- The classroom weather and movie projects use local example data. The React authentication frontend demonstrates validation only. Real application accounts use /api/account.