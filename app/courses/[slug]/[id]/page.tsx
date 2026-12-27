import { redirect } from "next/navigation";
import { enrollment } from "../../../../lib/access";
import { readFile } from "node:fs/promises";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import highlight from "rehype-highlight";
import { notFound } from "next/navigation";
import Link from "next/link";
import { courses, path } from "../../../data";
import { CourseIndex } from "../../../learning";
import { Exercise } from "../../../actions";
type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const { lessons } = await enrollment();
  return { title: lessons.find((l) => l.id === id)?.title };
}
export default async function Page({ params }: Props) {
  const { lessons, allowed } = await enrollment();
  if (!allowed.includes((await params).slug)) redirect("/courses");
  const { slug, id } = await params,
    i = lessons.findIndex((l) => l.id === id && courses[l.course][0] === slug),
    l = lessons[i];
  if (!l) notFound();
  const source = await readFile(
    "content/" +
      slug +
      "/" +
      String(l.module).padStart(2, "0") +
      "/" +
      l.id +
      ".mdx",
    "utf8",
  );
  const { default: Body } = await evaluate(source, {
    ...runtime,
    rehypePlugins: [highlight],
  });
  return (
    <div className="lesson-layout">
      <details className="modules" open>
        <summary>Lessons</summary>
        <CourseIndex course={l.course} current={id} />
      </details>
      <article>
        <Link href={"/courses/" + slug}>← {courses[l.course][1]} overview</Link>
        <h1>{l.title}</h1>
        <small>
          {l.module > 12
            ? "ADVANCED"
            : l.course >= 4 || l.module > 5
              ? "INTERMEDIATE"
              : "BEGINNER"}{" "}
          · {l.course >= 3 ? 12 : 8} MIN
        </small>
        <div id="reading">
          <Body />
        </div>
        <Exercise l={l} />
        <div className="row justify-between">
          {i > 0 && (
            <Link href={path(lessons[i - 1])}>← {lessons[i - 1].title}</Link>
          )}
          {lessons[i + 1] && (
            <Link href={path(lessons[i + 1])}>{lessons[i + 1].title} →</Link>
          )}
        </div>
      </article>
      <div className="toc">
        <small>ON THIS PAGE</small>
        <a href="#reading">Explanation</a>
        <a href="#exercise">Practice</a>
        <a href="#quiz">Knowledge check</a>
        <a href="#notes">Notes</a>
      </div>
    </div>
  );
}
