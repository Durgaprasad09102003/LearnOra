import { redirect } from "next/navigation";
import { enrollment } from "../../../lib/access";
import { courses } from "../../data";
import { Badge } from "../../catalog";
import { CourseIndex } from "../../learning";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: courses.find((c) => c[0] === slug)?.[1] };
}
export default async function Course({ params }: Props) {
  const { slug } = await params,
    i = courses.findIndex((c) => c[0] === slug);
  if (!(await enrollment()).allowed.includes(slug)) redirect("/courses");
  if (i < 0) notFound();
  return (
    <article>
      <Badge i={i} />
      <h1>{courses[i][1]}</h1>
      <p>{courses[i][2]}</p>
      <p>
        Prerequisites ·{" "}
        {
          [
            "None",
            "HTML elements",
            "Basic HTML",
            "JavaScript functions and arrays",
            "React components and state",
            "JavaScript and React",
          ][i]
        }
      </p>
      <CourseIndex course={i} />
    </article>
  );
}
