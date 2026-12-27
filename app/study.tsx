"use client";
import { useEnrollment } from "./enrollment";

import { useEffectEvent, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useStudent } from "./shell";
import { courses, path } from "./public-data";
type Attempt = {
  time: number;
  course: string;
  score: number;
  total: number;
  missed: string[];
};
function historyOf(raw: string): Attempt[] {
  try {
    const rows = JSON.parse(raw);
    return Array.isArray(rows)
      ? rows.filter(
          (r) =>
            typeof r?.course === "string" &&
            Number.isFinite(r.time) &&
            Number.isFinite(r.score) &&
            Number.isFinite(r.total) &&
            Array.isArray(r.missed) &&
            r.missed.every((x: unknown) => typeof x === "string"),
        )
      : [];
  } catch {
    return [];
  }
}
function Scores() {
  const { lessons } = useEnrollment();
  const { data } = useStudent(),
    rows = historyOf(data.attempts);
  return (
    <>
      <h2 className="my-5">Quiz history</h2>
      {!rows.length && <p>No mock tests taken yet.</p>}
      {rows.map((r) => (
        <details key={r.time} className="panel mb-2">
          <summary>
            {r.course} · {r.score}/{r.total} ·{" "}
            {new Date(r.time).toLocaleString()}
          </summary>
          {r.missed.length ? "Review these lessons" : "All answers correct"}
          {lessons
            .filter((l) => r.missed.includes(l.id))
            .map((l) => (
              <Link className="entry" href={path(l)} key={l.id}>
                {l.title}
              </Link>
            ))}
        </details>
      ))}
    </>
  );
}
export function Exam() {
  const { lessons, allowed } = useEnrollment();
  const { data, save } = useStudent();
  const [course, filter] = useState(-1),
    [module, select] = useState(0),
    [deadline, start] = useState(0),
    [seconds, tick] = useState(0),
    [answers, answer] = useState<Record<string, number>>({}),
    [done, finish] = useState(false);
  const subset = lessons.filter((l) => course === -1 || l.course === course);
  const rows = subset.filter((l) => !module || l.module === module);
  const missed = rows.filter((l) => answers[l.id] !== l.correct);
  const submitted = useRef(false);
  function submit(time: number) {
    if (submitted.current) return;
    submitted.current = true;
    const attempt = {
      course: courses[course]?.[1] || "Mixed",
      score: rows.length - missed.length,
      total: rows.length,
      time,
      missed: missed.map((l) => l.id),
    };
    save(
      "attempts",
      JSON.stringify([attempt, ...historyOf(data.attempts)].slice(0, 40)),
    );
    finish(true);
  }
  const onTimeout = useEffectEvent(submit);
  useEffect(() => {
    if (!deadline || done) return;
    const interval = setInterval(() => {
      tick(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
      if (Date.now() >= deadline) onTimeout(Date.now());
    }, 250);
    return () => clearInterval(interval);
  }, [deadline, done]);
  return (
    <>
      <h1>Mock tests</h1>
      {!deadline ? (
        <section className="panel">
          <div className="row">
            <select
              aria-label="Course"
              value={course}
              onChange={(e) => {
                filter(+e.target.value);
                select(0);
              }}
            >
              <option value={-1}>All courses</option>
              {courses.map(
                (c, i) =>
                  allowed.includes(c[0]) && (
                    <option key={i} value={i}>
                      {c[1]}
                    </option>
                  ),
              )}
            </select>
            {course !== -1 && (
              <select
                aria-label="Module"
                value={module}
                onChange={(e) => select(+e.target.value)}
              >
                <option value={0}>All published modules</option>
                {[...new Set(subset.map((l) => l.module))].map((m) => (
                  <option key={m} value={m}>
                    Module {m}
                  </option>
                ))}
              </select>
            )}
            <button
              className="primary"
              onClick={() => {
                submitted.current = false;
                answer({});
                finish(false);
                tick(rows.length * 45);
                start(Date.now() + rows.length * 45000);
              }}
            >
              Start test
            </button>
          </div>
          <p className="mt-4">
            {rows.length} questions · 45 seconds per question, shared across the
            test. Unanswered questions count as missed.
          </p>
        </section>
      ) : (
        <>
          <div className="panel sticky top-0 z-10 row justify-between">
            <strong>
              {done
                ? "Score " + (rows.length - missed.length) + "/" + rows.length
                : seconds + " seconds left"}
            </strong>
            <button
              className="primary"
              onClick={done ? () => start(0) : () => submit(Date.now())}
            >
              {done ? "Try another test" : "Submit answers"}
            </button>
          </div>
          {rows.map((l, i) => (
            <section className="panel my-4" key={l.id}>
              <small>
                {courses[l.course][1]} · MODULE {l.module}
              </small>
              <h3>
                {i + 1}. {l.question}
              </h3>
              {l.choices.map((choice, j) => (
                <label className="block py-2" key={j}>
                  <input
                    disabled={done}
                    type="radio"
                    name={l.id}
                    checked={answers[l.id] === j}
                    onChange={() => answer({ ...answers, [l.id]: j })}
                  />{" "}
                  {choice}
                </label>
              ))}
              {done && (
                <p>
                  <strong>
                    {answers[l.id] === l.correct ? "Correct" : "Review"} ·{" "}
                    {l.choices[l.correct]}
                  </strong>{" "}
                  {l.why}
                </p>
              )}
            </section>
          ))}
        </>
      )}
      <Scores />
    </>
  );
}
export function Dashboard() {
  const { lessons, allowed } = useEnrollment();
  const { data, email, save } = useStudent();
  const completed = lessons.filter((l) => data[l.id]);
  const next = lessons.find((l) => !data[l.id]);
  const notes = lessons.filter((l) => data["note" + l.id]);
  const projects = Object.keys(data).filter(
    (k) => k.startsWith("project-") && data[k] === "1",
  );
  const activeDays = new Set(
    [
      ...historyOf(data.attempts).map((a) => a.time),
      ...completed.map((l) => Number(data[l.id])).filter((t) => t > 100000),
    ].map((t) => new Date(t).toDateString()),
  );
  const d = new Date();
  if (!activeDays.has(d.toDateString())) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (activeDays.has(d.toDateString())) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return (
    <>
      <h1>Welcome, {data.profile || email.split("@")[0] || "learner"}</h1>
      <div className="cards my-5">
        {[
          [completed.length, "Lessons completed"],
          [projects.length, "Projects finished"],
          [streak, "Day streak · lessons and tests"],
        ].map(([n, label]) => (
          <div className="panel" key={label}>
            <h2>{n}</h2>
            <p>{label}</p>
          </div>
        ))}
      </div>
      {next && (
        <Link className="primary mb-6" href={path(next)}>
          Continue · {next.title} →
        </Link>
      )}
      <div className="row justify-between">
        <h2>Course progress</h2>
        <Link className="secondary" href="/certificates">
          Practice certificates
        </Link>
      </div>
      {courses.map(([slug, name], i) => {
        if (!allowed.includes(slug)) return null;
        const rows = lessons.filter((l) => l.course === i),
          n = rows.filter((l) => data[l.id]).length;
        return (
          <Link className="entry panel" href={"/courses/" + slug} key={slug}>
            <strong>{name}</strong>
            <progress className="flex-1 min-w-0" value={n} max={rows.length} />
            {n} / {rows.length}
          </Link>
        );
      })}
      <h2 className="my-4">Achievements</h2>
      <p>
        {[
          completed.length && "First lesson",
          completed.length >= 5 && "Five lessons",
          projects.length && "Project builder",
          historyOf(data.attempts).some(
            (r) => r.total > 0 && r.total === r.score,
          ) && "Perfect test",
        ]
          .filter(Boolean)
          .join(" · ") || "Finish a lesson for your first achievement."}
      </p>
      <h2 className="my-4">My notes</h2>
      {notes.length === 0 && (
        <p>Write a note inside a lesson to see it here.</p>
      )}
      {notes.map((l) => (
        <Link className="panel block my-3" href={path(l) + "#notes"} key={l.id}>
          <strong>{l.title}</strong>
          <p className="whitespace-pre-wrap break-all">{data["note" + l.id]}</p>
        </Link>
      ))}
      <Scores />
      <h2 className="my-4">Profile</h2>
      <label>
        Display name{" "}
        <input
          maxLength={50}
          value={data.profile || ""}
          onChange={(e) => save("profile", e.target.value)}
        />
      </label>
    </>
  );
}
export function Interview() {
  const { lessons, allowed } = useEnrollment();
  const [i, filter] = useState(-1),
    [level, set] = useState("All");
  return (
    <>
      <h1>Interview preparation</h1>
      <div className="row">
        <select aria-label="Topic" onChange={(e) => filter(+e.target.value)}>
          <option value={-1}>All topics</option>
          {courses.map(
            (c, j) =>
              allowed.includes(c[0]) && (
                <option key={j} value={j}>
                  {c[1]}
                </option>
              ),
          )}
        </select>
        <select aria-label="Level" onChange={(e) => set(e.target.value)}>
          {["All", "Beginner", "Intermediate", "Advanced"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      {lessons
        .filter(
          (l) =>
            (i === -1 || i === l.course) &&
            (level === "All" ||
              level ===
                (l.module > 12
                  ? "Advanced"
                  : l.module > 5 || l.course >= 4
                    ? "Intermediate"
                    : "Beginner")),
        )
        .map((l) => (
          <details className="panel my-3" key={l.id}>
            <summary>{l.question}</summary>
            <p>
              {l.choices[l.correct]}. {l.why}
            </p>
            <pre>{l.code}</pre>
            <Link className="primary" href={path(l)}>
              Follow-up · {l.title}
            </Link>
          </details>
        ))}
    </>
  );
}
