"use client";
import { useEnrollment } from "../enrollment";

import { useStudent } from "../shell";
import { courses, path } from "../public-data";
import Link from "next/link";
import { useState } from "react";
export default function Certificates() {
  const { data } = useStudent();
  const [selected, choose] = useState(useEnrollment().lessons[0]?.course ?? 0);
  const { lessons } = useEnrollment();
  const rows = lessons.filter((l) => l.course === selected);
  if (!rows.length) return <p>No courses assigned yet.</p>;
  const remaining = rows.filter(
    (l) => !data[l.id] || data["quiz" + l.id] !== String(l.correct),
  );
  const dates = rows.map((l) => Number(data[l.id])).filter((t) => t > 10000);
  return (
    <article>
      <div className="print:hidden">
        <h1>Practice certificates</h1>
        <p>
          Finish every published lesson and answer each knowledge check
          correctly to unlock a personal record of practice. These records cover
          the listed lessons only. They are self-reported and carry no
          accreditation.
        </p>
        <select
          aria-label="Certificate course"
          value={selected}
          onChange={(e) => choose(+e.target.value)}
        >
          {courses.map(
            (c, i) =>
              lessons.some((l) => courses[l.course][0] === c[0]) && (
                <option value={i} key={c[0]}>
                  {c[1]}
                </option>
              ),
          )}
        </select>
        <p>
          {rows.length - remaining.length} of {rows.length} lessons and
          knowledge checks complete.
        </p>
      </div>
      {remaining.length ? (
        <>
          <h2>Still to finish</h2>
          {remaining.map((l) => (
            <Link
              className="entry panel"
              key={l.id}
              href={path(l) + (data[l.id] ? "#quiz" : "")}
            >
              {l.title} · {data[l.id] ? "Review answer" : "Complete lesson"}
            </Link>
          ))}
        </>
      ) : (
        <>
          <section
            className="panel text-center"
            style={{ border: "5px double #7775dd", padding: "8%" }}
          >
            <small className="justify-center">
              LEARNORA · LEARN. BUILD. GROW.
            </small>
            <h1>Certificate of practice</h1>
            <p>Awarded to</p>
            <h2>{data.profile?.trim() || "Learnora learner"}</h2>
            <p>
              for completing the {rows.length} published {courses[selected][1]}{" "}
              lessons and their knowledge checks.
            </p>
            <p>
              Latest recorded lesson completion ·{" "}
              {dates.length
                ? new Date(Math.max(...dates)).toLocaleDateString()
                : "Date unavailable"}
            </p>
            <p>Personal learning record · Self-reported</p>
          </section>
          <div className="row my-4 print:hidden">
            <button className="primary" onClick={() => window.print()}>
              Print or save PDF
            </button>
            <Link href="/dashboard">Edit display name</Link>
          </div>
        </>
      )}
    </article>
  );
}
