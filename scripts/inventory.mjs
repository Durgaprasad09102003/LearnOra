import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const browser = JSON.parse(read("content/projects.json"));
const server = JSON.parse(read("content/workshops.json"));
const projects = [...browser, ...server];
const build = buildSync({
  entryPoints: ["app/data.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { lessons, courses, modulesFor } = await import(
  "data:text/javascript;base64," +
    Buffer.from(build.outputFiles[0].contents).toString("base64")
);
const old = read("CONTENT_PROGRESS.md");
const start = old.indexOf("# 6. Complete HTML Curriculum");
if (start < 0) throw Error("Missing original checklist");
const out = [
  "# Learnora content inventory",
  "",
  lessons.length +
    " published lessons across " +
    courses.reduce((sum, c, i) => sum + modulesFor(i).length, 0) +
    " modules. " +
    browser.length +
    " browser projects and " +
    server.length +
    " full-stack workshops.",
  "",
  "Implemented indicates available lesson files or exercise source. It does not establish exhaustive topic coverage. Review IMPLEMENTATION_PLAN.md for verification and limitations.",
  "",
];
const handled = new Set();
for (const [i, [slug, title]] of courses.entries()) {
  const rows = lessons.filter((l) => l.course === i);
  out.push(
    "## " + title + " · In progress · " + rows.length + " lessons",
    "",
    "| Module | Lesson | Example | Exercise | Quiz |",
    "|---|---|---|---|---|",
  );
  for (const l of rows) {
    const path =
      "content/" +
      slug +
      "/" +
      String(l.module).padStart(2, "0") +
      "/" +
      l.id +
      ".mdx";
    const localized = read(path).includes('lang="te"')
      ? " · Telugu summary"
      : "";
    out.push(
      "| " +
        l.module +
        ". " +
        modulesFor(i)[l.module - 1] +
        " | [" +
        l.title +
        "](" +
        path +
        ")" +
        localized +
        " | Implemented | Implemented | Implemented |",
    );
  }
  out.push("");
  for (const p of projects.filter((p) => p.course === i)) {
    if (handled.has(p.id)) throw Error("Duplicate project " + p.id);
    handled.add(p.id);
    out.push(
      "- [x] Implemented — " +
        p.title +
        " · " +
        (p.major ? "major" : "mini") +
        " · /projects/" +
        p.id,
    );
  }
  out.push("");
}
const aliases = {
  "Restaurant menu": "menu",
  "Pricing table": "pricing",
  "Professional responsive portfolio": "portfolio-css",
  "Travel management platform": "itinerary",
};
const partial = {
  "Complete e-commerce platform": "store",
  "Full-stack travel website": "next-travel",
  "SaaS productivity platform": "next-planner",
  "API-powered travel application": "travel-js",
  "Weather application": "weather",
  "Movie search application": "movies",
  "Full-stack e-commerce application": "next-store",
};
let current = -1,
  projectSection = false,
  major = false;
const scope = old
  .slice(start)
  .split("\n")
  .map((line) => {
    const header = line.match(/^# (\d+)\. Complete/);
    if (header) {
      current = Number(header[1]) - 6;
      projectSection = false;
    }
    if (/^## /.test(line)) {
      projectSection = /Projects/.test(line);
      major = line.includes("Major");
    }
    if (/^Major projects:/i.test(line)) major = true;
    if (/^Mini projects:/i.test(line)) major = false;
    if (!projectSection) return line;
    const match = line.match(
      /^- \[[ x]\] (?:Not started|In progress|Implemented|Verified) — (.+)$/,
    );
    if (!match) return line;
    const name = match[1].trim();
    const p = projects.find(
      (p) =>
        p.course === current &&
        Boolean(p.major) === major &&
        (p.title.toLowerCase() === name.toLowerCase() ||
          p.id === aliases[name] ||
          p.id === partial[name]),
    );
    if (!p) return line;
    return partial[name]
      ? "- [ ] In progress — " + name
      : "- [x] Implemented — " + name;
  });
writeFileSync("CONTENT_PROGRESS.md", out.concat(scope).join("\n"));
console.log({
  lessons: lessons.length,
  browser: browser.length,
  server: server.length,
  major: projects.filter((p) => p.major).length,
});
