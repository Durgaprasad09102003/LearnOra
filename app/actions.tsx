"use client";
import { useEnrollment } from "./enrollment";
import type { Lesson } from "./data";
import { LocalCode } from "./learning";
import dynamic from "next/dynamic";
import { useStudent } from "./shell";
import { courses, path } from "./public-data";
import Link from "next/link";
import { ArrowRight, CheckCircle, Bookmark } from "lucide-react";
export const Lab = dynamic(() => import("./lab"), { ssr: false });
export function List({ mode, course }: { mode?: string; course?: number }) {
  const { data, email } = useStudent();
  const { lessons } = useEnrollment();
  const rows = lessons.filter(
    (l) =>
      (course === undefined || course === l.course) &&
      (mode !== "bookmarks" || data["star" + l.id]),
  );
  return (
    <>
      {mode === "progress" && (
        <p>
          {rows.filter((l) => data[l.id]).length} of {rows.length} published
          lessons completed ·{" "}
          {email ? "Account progress" : "Saved on this browser"}
        </p>
      )}
      {!rows.length && mode === "bookmarks" && (
        <p>Bookmark a lesson to return to it here.</p>
      )}
      {rows.map((l) => (
        <Link
          className="panel entry"
          href={path(l) + (mode === "practice" ? "#exercise" : "")}
          key={l.id}
        >
          {data[l.id] && <CheckCircle size={18} />}
          <div>
            <small>{courses[l.course][1]}</small>
            {mode === "practice" ? l.task : l.title}
            {mode === "progress" && data["note" + l.id] && (
              <p>{data["note" + l.id]}</p>
            )}
          </div>
          <ArrowRight size={17} />
        </Link>
      ))}
    </>
  );
}
export function Exercise({ l }: { l: Lesson }) {
  const { data, save } = useStudent(),
    star = "star" + l.id,
    a = data["quiz" + l.id];
  return (
    <>
      <h2 id="exercise">Try it yourself</h2>
      <p>{l.task}</p>
      <details>
        <summary>Hint</summary>
        {l.hint}
      </details>
      {l.course < 4 ? <Lab lesson={l} /> : <LocalCode {...l} />}
      <details>
        <summary>Show solution</summary>
        {l.course < 4 ? (
          <pre>{l.code.replace(l.replace, l.answer)}</pre>
        ) : (
          <LocalCode
            {...l}
            solution
            code={l.code.replace(l.replace, l.answer)}
          />
        )}
        {l.hint}
      </details>
      <h2 id="quiz">Check your understanding</h2>
      <p>{l.question}</p>
      <div className="row">
        {l.choices.map((v, i) => (
          <button
            key={v}
            className={String(i) === a ? "primary" : "secondary"}
            onClick={() => save("quiz" + l.id, String(i))}
          >
            {v}
          </button>
        ))}
      </div>
      {a && (
        <p role="status">
          {Number(a) === l.correct ? "Correct. " : "Try again. "}
          {l.why}
        </p>
      )}
      <h2 id="notes">Personal notes</h2>
      <textarea
        aria-label="Personal notes"
        placeholder="Saved automatically on this device"
        value={data["note" + l.id] || ""}
        onChange={(e) => save("note" + l.id, e.target.value)}
      />
      <div className="row my-5">
        <button
          className="primary"
          onClick={() => save(l.id, data[l.id] ? "" : String(Date.now()))}
        >
          {data[l.id] ? "Completed · Undo" : "Mark complete"}
        </button>
        <button
          className="secondary"
          onClick={() => save(star, data[star] ? "" : "1")}
        >
          <Bookmark size={17} />
          {data[star] ? "Bookmarked" : "Bookmark"}
        </button>
      </div>
    </>
  );
}
