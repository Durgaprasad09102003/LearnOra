"use client";
import { useEnrollment } from "./enrollment";

import { path, modulesFor } from "./public-data";
import { useStudent } from "./shell";
import Link from "next/link";
export function CourseIndex({
  course,
  current,
}: {
  course: number;
  current?: string;
}) {
  const { data } = useStudent();
  const { lessons } = useEnrollment();
  const rows = lessons.filter((x) => x.course === course);
  const done = rows.filter((x) => data[x.id]).length;
  return (
    <section className="panel syllabus">
      <h3>Course modules</h3>
      {rows.length > 0 && (
        <>
          <p>
            {done} of {rows.length} published lessons complete
          </p>
          <progress className="w-full" max={rows.length} value={done} />
        </>
      )}
      {modulesFor(course).map((title, i) => {
        const items = rows.filter((x) => x.module === i + 1);
        return (
          <div id={"module-" + (i + 1)} key={title} className="py-2">
            <strong>
              {i + 1}. {title}
            </strong>
            {items.length ? (
              items.map((l) => (
                <Link
                  key={l.id}
                  href={path(l)}
                  className="block py-1"
                  aria-current={current === l.id ? "page" : undefined}
                >
                  {data[l.id] ? "✓ " : ""}
                  {l.title}
                </Link>
              ))
            ) : (
              <p className="text-xs">Planned</p>
            )}
          </div>
        );
      })}
    </section>
  );
}
export function LocalCode({
  id,
  course,
  code,
  solution = false,
}: {
  solution?: boolean;
  id: string;
  course: number;
  code: string;
}) {
  const file =
    course === 4
      ? id === "boundaries"
        ? "error.tsx"
        : id === "responses"
          ? "route.ts"
          : "page.tsx"
      : id === "database"
        ? "study.mjs"
        : "server.mjs";
  return (
    <>
      <pre>{code}</pre>
      <a
        className="secondary w-fit"
        download={file}
        href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)}
      >
        {solution ? "Download solution · " : "Download "}
        {file}
      </a>
    </>
  );
}
