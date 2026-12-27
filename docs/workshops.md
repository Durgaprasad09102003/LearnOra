# Downloadable workshop guide

Open /projects and choose Next.js or MERN. Each workshop has a challenge ZIP and a solution ZIP. The challenge provides a working sign-in flow and a project brief. Learners implement the data operations and interface in domain.mjs and Workspace.jsx. The solution supplies both files.

## Run a download

1. Extract one archive into its own folder outside the Learnora repository. Use Node 22.20 or compatible. Open a terminal in the extracted folder.
2. Copy .env.example to .env using `Copy-Item .env.example .env` in PowerShell. Each archive points to its own study database on port 27018. For MongoDB Community Server on the standard port change only the port to 27017. Never use the live learners database for exercises.
3. Use `npm.cmd install` to resolve dependencies and `npm.cmd run dev` to start the local server. Use exactly http://127.0.0.1:4100 for Express or http://127.0.0.1:4101 for Next.js to match APP_URL. Stop with Ctrl+C before starting another app on the same port.
4. Register a fictional username, using 3–30 letters, digits, underscores or hyphens, and a new practice password of at least ten characters. To test two accounts use separate browser profiles. Use no real customer or student data.
5. Follow the acceptance test in the README and inspect the relevant study database in Compass.

## Architecture

The build reads content/workshops.json and packages repository source with scripts/workshops.mjs using a fixed file list. A dependency manifest, example environment, documentation and starter or solution code ship together. Generated archives live under public/downloads. The application does not accept or execute learner-uploaded server modules. Changes to workshop templates require restarting the dev command or running node scripts/workshops.mjs.

The Express adapter builds React locally using esbuild. The Next.js adapter uses the App Router and a Node route handler. Both send a Web Request to api.mjs. Registration creates a salted scrypt hash. Authentication rotates an opaque cookie and stores a digest in the database. Mutations require a matching origin and JSON content type. Each project-specific handler receives the authenticated username independently of the submitted body.

| Source directory | Core exercise |
| --- | --- |
| records | Private CRUD, typed fields, filtering and monetary totals |
| auth | Change a password with current-password confirmation and session revocation |
| academy | Publish lessons and grade submissions without exposing the stored answer |
| chat | Notify subscribers using server-sent events and read persisted messages on reconnect |
| shop | Recalculate prices and store idempotent order snapshots |
| jobs | Publish positions and enforce cover-letter visibility |
| social | Shared channels with replies and per-account likes |
| blog | Author-scoped drafts and publication to registered readers |
| files | UTF-8 text-only uploads with server-side filename and byte checks |
| gallery | Store user-created SVG palettes as data and manage favorites |
| dashboard | Set ADMIN_ID to the trusted workshopusers ID in .env and restart to enable operator access |
| links | Create account-scoped short links with an explicit destination review |

## Scope and deployment

These are local educational applications. Shipping them publicly requires a separate deployment and security review. Do not put real payment data into the storefront. Orders are practice records. The travel planner stores destinations and budgets and does not make reservations. Live chat uses one process. The publisher and job board are shared by registered classroom accounts. The text upload exercise deliberately rejects arbitrary files. Verify origin, HTTPS, session policy, backups, monitoring, request limits, data retention, dependency updates and deployment-specific networking before hosting.

## Maintainer tests

Install the main dependencies and then `npm.cmd ci --prefix workshops` for the integration fixtures. Run `npm.cmd run build` followed by `npm.cmd run test:local`. The tests open the actual ZIP downloads, transpile their sources, then exercise representative extracted servers under workshops/.runs with test data in learnora_test. Leave ports 3187, 4310, 4311 and 27187 available. Browser projects use separate sandbox tests. An archive parse is not equivalent to a full user journey.