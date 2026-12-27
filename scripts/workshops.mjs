import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { zipSync, strToU8 } from "fflate";
const read = (file) => readFileSync(file, "utf8");
const rows = JSON.parse(read("content/workshops.json"));
const deps = JSON.parse(read("workshops/package.json")).dependencies;
mkdirSync(".learnora-downloads", { recursive: true });
for (const project of rows) {
  const next = project.course === 4;
  const port = next ? 4101 : 4100;
  const database = "learnora_lab_" + project.id.replaceAll("-", "_");
  const base = Object.fromEntries(
    Object.entries(deps).filter(
      ([key]) => !["express", "esbuild"].includes(key),
    ),
  );
  const pkg = {
    name: project.id,
    private: true,
    version: "1.0.0",
    scripts: next
      ? {
          dev: "next dev --webpack -p 4101 -H 127.0.0.1",
          build: "next build --webpack",
          start: "next start -p 4101 -H 127.0.0.1",
        }
      : {
          dev: "node --env-file=.env server.mjs",
          start: "node --env-file=.env server.mjs",
        },
    dependencies: next
      ? { ...base, next: JSON.parse(read("package.json")).dependencies.next }
      : deps,
  };
  const files = {
    "package.json": JSON.stringify(pkg, null, 2),
    ".env.example":
      "MONGODB_URI=mongodb://127.0.0.1:27018/" +
      database +
      "\nAPP_URL=http://127.0.0.1:" +
      port +
      "\nPORT=" +
      port +
      "\n",
    ".gitignore": "node_modules\n.env\n.next\npublic/app.js\n",
    "project.mjs": "export const project = " + JSON.stringify(project, null, 2),
    "api.mjs": read("workshops/shared/api.mjs"),
    "client.jsx": read("workshops/shared/client.jsx"),
    [next ? "style.css" : "public/style.css"]: read(
      "workshops/shared/style.css",
    ),
  };
  for (const path of next
    ? ["app/layout.jsx", "app/page.jsx", "app/api/[action]/route.js"]
    : ["entry.jsx", "server.mjs", "public/index.html"])
    files[path] = read("workshops/" + (next ? "next" : "express") + "/" + path);
  if (project.kind === "links")
    files["app/go/[code]/page.jsx"] = read("workshops/links/page.jsx");
  if (project.kind === "dashboard") files[".env.example"] += "ADMIN_ID=\n";
  for (const mode of ["starter", "solution"]) {
    const starter = mode === "starter";
    files["domain.mjs"] = starter
      ? 'export async function handle({method,reply,fail}){\n  if(method==="GET")return reply([])\n  return fail("Build this operation in domain.mjs",501)\n}'
      : read("workshops/" + project.kind + "/domain.mjs");
    files["Workspace.jsx"] = starter
      ? 'import React from "react"\nimport {project} from "./project.mjs"\nexport default function Workspace({user,request}){return <section className="panel"><h2>Welcome, {user}</h2><p>{project.brief}</p><p>Begin in Workspace.jsx and domain.mjs.</p></section>}'
      : read("workshops/" + project.kind + "/Workspace.jsx");
    files["README.md"] = [
      "# " + project.title + " · " + mode,
      project.brief,
      "## Run locally",
      "Use Node 22.20 or compatible and a local MongoDB server. Copy .env.example to .env. Port 27018 is the Learnora local helper. Use 27017 for the default Windows service. Keep the distinct database name. Run npm install and npm run dev. Visit http://127.0.0.1:" +
        port +
        ". Register a fictional user and a new practice password. Use exactly this origin for requests.",
      "## Map",
      "The browser mounts client.jsx. Authentication requests go to api.mjs through " +
        (next ? "app/api/[action]/route.js" : "server.mjs") +
        ". The server attaches the validated username and sends item requests to domain.mjs. Workspace.jsx displays records and handles interactions. project.mjs contains the exercise and public configuration.",
      "## Contract",
      "POST /api/register or /api/login accepts name and password. GET /api/session returns the current name. POST /api/logout invalidates the cookie. Use GET /api/items to read data. Each project defines its own write operations. See domain.mjs for exact JSON shapes and supported changes. Use JSON requests from the configured origin. Check HTTP status before displaying a result.",
      "## Acceptance test",
      project.tests,
      "## Troubleshooting",
      "An origin error usually means you used localhost instead of 127.0.0.1. If the database is unreachable check MONGODB_URI and restart. Restart the Express server after source edits to rebuild the browser bundle. Stop one lab before starting another on the same port.",
      "## Deployment",
      "This is a local teaching app. Use fictional data. Before hosting, configure a private production database, TLS, a trusted origin, per-client rate limits, monitoring, backups and a hosting-compatible listener. " +
        (next
          ? "Build with npm run build before npm start."
          : "Prebuild client assets and run Node in a long-lived process."),
    ].join("\n\n");
    writeFileSync(
      ".learnora-downloads/" + project.id + "-" + mode + ".zip",
      zipSync(
        Object.fromEntries(
          Object.entries(files).map(([name, source]) => [
            name,
            strToU8(source),
          ]),
        ),
      ),
    );
  }
}
console.log("Built " + rows.length * 2 + " source archives");
