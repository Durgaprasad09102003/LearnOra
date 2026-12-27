"use client";
import { useEnrollment } from "./enrollment";

import { useState } from "react";
import Link from "next/link";

import { courses, path } from "./public-data";
import { Lab } from "./actions";
import { useStudent } from "./shell";
export function Gallery() {
  const { projects, workshops, allowed } = useEnrollment();
  const [course, choose] = useState(-1);
  const [kind, filter] = useState("All");
  const items = [
    ...workshops,
    ...projects.map((p) => ({
      ...p,
      major: p.major ?? false,
      hours: p.hours ?? 0,
    })),
  ];
  const { data } = useStudent();
  return (
    <>
      <h1>Projects</h1>
      <p>Build from a brief or follow the guided solution.</p>
      <select
        className="my-5"
        aria-label="Filter projects"
        value={course}
        onChange={(e) => choose(+e.target.value)}
      >
        <option value={-1}>All technologies</option>
        {courses.map(
          (c, i) =>
            allowed.includes(c[0]) && (
              <option key={i} value={i}>
                {c[1]}
              </option>
            ),
        )}
      </select>
      <select
        className="my-5 ml-2"
        aria-label="Project size"
        value={kind}
        onChange={(e) => filter(e.target.value)}
      >
        {["All", "Mini", "Major"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <div className="cards">
        {items
          .filter((p) => kind === "All" || p.major === (kind === "Major"))
          .filter((p) => course === -1 || course === p.course)
          .map((p) => (
            <Link
              className="panel course"
              key={p.id}
              href={"/projects/" + p.id}
            >
              <small>
                {courses[p.course][1]} · {p.major ? "MAJOR" : "MINI"} PROJECT
              </small>
              <h3>{p.title}</h3>
              <p>{p.brief}</p>
              <footer>
                {p.hours
                  ? (p.major ? "Advanced" : "Intermediate") +
                    " · " +
                    p.hours +
                    " hours"
                  : p.course > 1
                    ? "Intermediate · 45 min"
                    : "Beginner · 25 min"}{" "}
                {data["project-" + p.id] === "1" ? "✓" : ""}
              </footer>
            </Link>
          ))}
      </div>
    </>
  );
}
export function Project({ id }: { id: string }) {
  const { projects, lessons } = useEnrollment();
  const p = projects.find((x) => x.id === id)!;
  const [guided, mode] = useState(false);
  const { data, save } = useStudent();
  const prerequisite = lessons.find((l) => l.course === p.course)!;
  const react = p.course === 3,
    key = "project-" + id;
  const source = guided ? p.solution : p.starter;
  return (
    <article>
      <Link href="/projects">← Projects</Link>
      <h1>{p.title}</h1>
      <p>{p.brief}</p>
      <Link href={path(prerequisite)}>Review · {prerequisite.title}</Link>
      <div className="row my-5">
        {["Challenge", "Guided"].map((v, i) => (
          <button
            key={v}
            className={guided === !!i ? "primary" : "secondary"}
            onClick={() => mode(!!i)}
          >
            {v}
          </button>
        ))}
      </div>
      {guided ? (
        <>
          <h2>Build steps</h2>
          <ol>
            {p.steps.split(". ").map((s, j) => (
              <li key={s}>
                {j + 1}. {s}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <details>
          <summary>Hint</summary>
          {p.steps.split(". ")[0]}
        </details>
      )}
      <p>Save before switching modes. Each mode has its own saved draft.</p>
      <Lab
        key={String(guided)}
        lesson={{
          ...prerequisite,
          course: react ? 3 : 0,
          id: "project-" + id + (guided ? "-guide" : "-challenge"),
          code: source,
        }}
      />
      <h2>Acceptance test</h2>
      <p>{p.tests}</p>
      <details>
        <summary>Run locally and deploy</summary>
        {react
          ? "Download the ZIP and extract it. Run npm install, npm run dev and npm run build. Upload dist to a static host. The exported Vite app includes App.jsx and a main.jsx entry point."
          : "Download the ZIP and extract all files. Open index.html in a browser. Upload the entire directory to a static host and revisit the public URL on a phone."}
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
