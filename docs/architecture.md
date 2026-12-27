# Learnora developer guide

## Sources of truth

The session-protected reader uses trusted repository MDX. Database entries are supplemental Markdown in /library, managed at /admin. The two catalogs have separate URLs and publishing flows. Never evaluate submitted Markdown as JavaScript. Database entries do not automatically create scored tests or extend the MDX curriculum.

## Add a module and lesson

1. Inspect app/data.ts and app/outline.json. Courses use numeric positions. Append a course rather than reordering published positions. When the number of modules changes, update the offsets in modulesFor.
2. Create content/<slug>/<two-digit module>/<id>.mdx. Use a unique lowercase hyphenated ID across the platform. Start at heading level two. Explain the problem, trace the example, give expected output and a debugging procedure.
3. Add metadata to the corresponding content JSON array imported by app/data.ts. The five original entries live in app/data.ts. Use numeric course and module, id, title, task, hint, starter code in code, a unique replace substring, replacement answer, question, choices, zero-based correct index and explanation in why. Make sure replace matches the source exactly. Metadata drives navigation, search, progress, interview review and mock tests.
4. Check app/learning.tsx for download file names when adding a server exercise. Keep browser code inside app/preview.ts. Browser labs cover HTML, CSS, JavaScript and React. Node, Next.js and MongoDB examples run on a learner's own machine.
5. Run the TypeScript check, production build and Playwright tests. Review rendered output and test interactions separately. An automated smoke test cannot confirm teaching quality. Update both progress files.

## Projects and assessments

Add a record in content/projects.json with course, id, title, brief, starter, solution, steps and tests. Keep the ID unique. React runs through App in the preview. Other projects use a self-contained HTML document. Provide deployment notes and manual acceptance checks. Challenge and guided drafts use independent identifiers. The project checkbox is self-reported.

Add short mixed questions to app/drills/page.tsx and standalone coding tasks to app/challenges/page.tsx. The latter compares serialized return values in the parent after a sandboxed worker runs the function. Limit exercises to deterministic JSON-compatible results. This provides practice feedback only. It is not a trusted exam system. General playgrounds can still consume substantial resources.

## Progress and access

app/shell.tsx holds local state and serializes account updates to /api/account. The learners collection stores per-account settings, saved code, notes, latest quiz selections and up to 40 timed attempts. The mock test uses 45 seconds per question in one shared time pool. /certificates reads current progress and quiz answers to provide self-reported practice records. No externally verifiable credential is issued.

lib/db.ts defines MongoDB sessions and the learner model. /api/library checks the database role on the server for every privileged request. Database entries can be published, unpublished, ordered, previewed and deleted. Suspended users lose their session. Administration is bootstrapped offline as described in README.md.

Mail uses /api/mail. Use a trusted SMTP provider and a fixed APP_URL for token links. Reset and verification tokens expire in 30 minutes and are consumed once. Test SMTP in a staging inbox before enabling delivery. The in-process throttles are suitable only for a single development instance.

## Test interpretation

tests/content.spec.ts validates metadata and file presence, transpiles backend examples, and opens browser starters, edited examples and guided projects inside isolated frames. JavaScript syntax checks do not start each backend or connect to external services. tests/learn.spec.ts checks desktop and narrow layouts. tests/account.spec.ts and tests/platform.spec.ts exercise account import, authorization and library visibility. tests/challenge.spec.ts checks correct, incorrect and time-limited results. tests/drill.spec.ts checks mixed answer feedback and certificate eligibility. Tests create disposable records in a separate local database.
The server reads learners.allowedCourses on each protected request and sends only assigned exercise and project data. The account API checks course membership in the database update filter. ZIP files are served from .learnora-downloads through the protected download route. See README.md for assignment and migration steps.
