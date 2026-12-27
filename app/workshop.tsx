"use client";
import { useEnrollment } from "./enrollment";

import { useState } from "react";
import Link from "next/link";
import { courses } from "./public-data";
import { useStudent } from "./shell";

const guides = {
  blog: [
    "Define article title, body, publisher and publication status. Separate the current edit target from the list of visible posts.",
    "Read only published items and the signed-in author’s drafts. Never rely on a browser filter to protect a private draft.",
    "Use owner constraints when changing or deleting a post. Verify publication and withdrawal with a second registered reader.",
  ],
  links: [
    "Parse HTTPS targets and reject credentials before storing a destination. Generate a short code and enforce uniqueness with a database index.",
    "Build a private /go/[code] page that finds only links owned by the active learner. Show the full destination before allowing navigation.",
    "Delete a code, then revisit the short path. Check that the original address is no longer offered.",
  ],
  files: [
    "Read a UTF-8 file through the browser File API, check the byte length and send JSON containing its filename and text.",
    "On the server independently validate the .txt extension, simple filename, byte count and control characters. Store text inside the document and never treat the submitted filename as a server path.",
    "Render contents as plain text. Use an encoded text download and filter queries by owner. Test invalid names and an oversized upload.",
  ],
  dashboard: [
    "Create a normal test user. Copy its ID from workshopusers in Compass, set ADMIN_ID in .env and restart. Keep this variable on the server.",
    "Filter ordinary users by ticket author on the server. A verified operator ID enables the full queue and update operation.",
    "Display total and unresolved counts derived from the returned rows. Ensure the server rejects attempts to update status as an ordinary user.",
  ],
  gallery: [
    "Sketch an SVG scene that uses only chosen palette colors. Store the title and two hexadecimal colors instead of arbitrary SVG markup.",
    "Validate both colors on the server and attach the authenticated owner. Use the saved values as attributes in a fixed SVG component.",
    "Persist favorite status with a PATCH request. Check that filtering and deletion stay consistent after a reload.",
  ],
  chat: [
    "Store each message with a room and a server-assigned author. Read the latest hundred records and reverse the newest-first database order for display.",
    "Keep an EventSource connected to GET /api/events. After a successful write the Express server sends a change signal without message contents. Fetch the authorized list again on each signal.",
    "Close the stream on unmount. Fetch current records when reconnecting so missed notifications never lose saved messages. Multiple server instances would need a shared event bus.",
  ],
  auth: [
    "Register a fictional user and follow the session cookie through the network panel. The session endpoint only returns public account details.",
    "Before changing a password, compare the supplied current password against the stored salted hash. Never send a password hash to the browser.",
    "Write the replacement hash with a fresh salt and remove the session in the same operation. Reject changes if the previous hash was replaced by another request.",
  ],
  records: [
    "Draw a form with one control per field. Keep the selected record separate from the search query so filtering cannot change what is being edited.",
    "Validate the fields on the server. The owner comes from the session. A document ID alone is insufficient for edits, so include both ID and owner in the database filter.",
    "Read the latest records after each save. Filter text values case-insensitively. For money, sum integer minor units before displaying two decimal places.",
  ],
  academy: [
    "Design one document per lesson with a title, explanation, question, private answer and list of learners who passed.",
    "Keep grading on the server. Remove the answer from every list response and return only the viewer’s progress and the author’s aggregate count.",
    "Use $addToSet to record a pass once. Reload the list and recompute the progress bar. Try submitting the same correct answer twice.",
  ],
  jobs: [
    "Give each job an owner, description, location and an array of applicants. Use the signed-in name to establish identity.",
    "Check the open flag and absence of a previous application in a single update. This prevents two rapid requests from creating duplicate applications.",
    "Before sending a listing, strip other applicants’ letters unless the viewer owns the job. Verify this in the Network tab with a third account.",
  ],
  social: [
    "Assign each post a channel and an author. Read the latest hundred records in descending order and filter the current channel in React.",
    "Use atomic set operations for likes and push a separate author and text pair for each reply. Permit only the author to remove a post.",
    "Schedule the next read after the previous one finishes. Clear the timer on unmount. Compare the two browser tabs and consider when a persistent connection would reduce traffic.",
  ],
  shop: [
    "Store quantities by product ID. Calculate the basket from those quantities and the catalog. Send only IDs, quantities and a unique checkout reference.",
    "Look up prices again on the server and store a snapshot of order lines in integer minor units. A future price change must not alter the order history.",
    "Index the checkout reference together with the buyer. Retrying the same checkout reuses an order. Limit cancellation to placed orders owned by the current buyer.",
  ],
};
export default function Workshop({ id }: { id: string }) {
  const { workshops: rows } = useEnrollment();
  const p = rows.find((r) => r.id === id)!;
  const [guided, set] = useState(false);
  const { data, save } = useStudent();
  const next = p.course === 4;
  const port = next ? 4101 : 4100;
  const steps = guides[p.kind as keyof typeof guides];
  const key = "project-" + id;
  return (
    <article>
      <Link href="/projects">← All projects</Link>
      <small className="mt-6">
        {courses[p.course][1]} · {p.major ? "MAJOR" : "MINI"} PROJECT ·{" "}
        {p.hours} HOURS
      </small>
      <h1>{p.title}</h1>
      <p>{p.brief}</p>
      <div className="row">
        {["Challenge", "Guided"].map((label, i) => (
          <button
            key={label}
            className={guided === !!i ? "primary" : "secondary"}
            onClick={() => set(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      <section className="panel my-6">
        <h2>{guided ? "Guided implementation" : "Your challenge"}</h2>
        <p>
          {guided
            ? "Follow a request from a React event through validation and persistence. Compare your implementation against the solution."
            : "The starter includes registration, sessions and database connectivity. Implement Workspace.jsx and domain.mjs to meet the acceptance test."}
        </p>
        {p.fields && (
          <p>Form fields · {p.fields.map((f) => f.label).join(", ")}</p>
        )}
        {guided ? (
          <ol>
            {steps.map((s, i) => (
              <li key={s} className="mb-3">
                {i + 1}. {s}
              </li>
            ))}
          </ol>
        ) : (
          <details>
            <summary>Hint</summary>
            {steps[0]}
          </details>
        )}
        <a
          className="primary"
          download
          href={
            "/downloads/" + id + (guided ? "-solution" : "-starter") + ".zip"
          }
        >
          Download {guided ? "solution" : "starter"} ZIP
        </a>
      </section>
      <h2>Set up your workspace</h2>
      <p>
        First study React forms, HTTP and MongoDB. Extract the ZIP into a new
        directory. Open PowerShell there with Node 22 and a local MongoDB server
        running. Use a fictional practice account and a unique password.
      </p>
      <pre>
        {"Copy-Item .env.example .env\nnpm.cmd install\nnpm.cmd run dev"}
      </pre>
      <p>
        The first command creates local settings. Use MongoDB port 27018 with
        the Learnora helper or 27017 with a standard service. Keep the dedicated
        database name. Install downloads dependencies and dev starts your own
        server. Open http://127.0.0.1:{port} and register. Preserve the exact
        host and port to match APP_URL.
      </p>
      <h2>Follow the data</h2>
      <pre>
        {"client.jsx → Workspace.jsx\n      ↓ JSON over HTTP\n" +
          (next ? "app/api/[action]/route.js" : "server.mjs") +
          "\n      ↓ api.mjs checks the session\ndomain.mjs → MongoDB"}
      </pre>
      <p>
        GET /api/items returns the current view. Check the workshop source for
        its supported write operations. Unauthenticated requests receive a 401.
        Use the browser Network panel to compare request payloads with database
        records in Compass.
      </p>
      <h2>Acceptance test</h2>
      <p>{p.tests}</p>
      <details>
        <summary>Debugging and deployment</summary>
        <p>
          Restart after edits to server files. If a request fails with 403,
          check the exact origin and permissions. Confirm MongoDB is listening
          on your configured port. For public hosting use HTTPS, a private
          database, restricted credentials, stronger throttling and backups.{" "}
          {next
            ? "Run npm run build and npm start on a Node host."
            : "Move the client build to deployment and configure the listener for your Node host."}{" "}
          These examples target local learning. Stop one server before launching
          another on the same port.
        </p>
      </details>
      <button
        className="primary"
        onClick={() => save(key, data[key] ? "" : "1")}
      >
        {data[key] ? "Completed · Undo" : "I tested my project"}
      </button>
    </article>
  );
}
