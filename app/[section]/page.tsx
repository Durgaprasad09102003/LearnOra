import { enrollment } from "../../lib/access";
import MailForm from "../mail-form";
import Info, { info } from "../info";
import { Gallery } from "../projects";
import { Interview, Exam, Dashboard } from "../study";
import { notFound } from "next/navigation";
import Catalog, { Badge } from "../catalog";
import { courses } from "../data";
import { Lab, List } from "../actions";
import Link from "next/link";
const pages: Record<string, string> = {
  about: "About Learnora",
  faq: "Frequently asked questions",
  privacy: "Privacy policy",
  terms: "Terms of use",
  forgot: "Forgot password",
  reset: "Reset password",
  verify: "Verify email",
  contact: "Contact Learnora",
  projects: "Projects",
  dashboard: "Dashboard",
  assessments: "Mock tests",
  interview: "Interview",
  courses: "Courses",
  roadmap: "Learning roadmap",
  practice: "Practice",
  playground: "Code playground",
  bookmarks: "Bookmarks",
  progress: "My progress",
};
type Props = { params: Promise<{ section: string }> };
export function generateStaticParams() {
  return Object.keys(pages)
    .filter((section) => section !== "courses")
    .map((section) => ({ section }));
}
export async function generateMetadata({ params }: Props) {
  return { title: pages[(await params).section] };
}
export default async function Page({ params }: Props) {
  const { section: s } = await params;
  const { allowed } = await enrollment();
  if (
    !allowed.length &&
    [
      "projects",
      "assessments",
      "interview",
      "playground",
      "roadmap",
      "practice",
    ].includes(s)
  )
    return <Catalog />;
  if (s === "projects") return <Gallery />;
  if (s === "dashboard") return <Dashboard />;
  if (s === "assessments") return <Exam />;
  if (s === "interview") return <Interview />;
  if (!Object.hasOwn(pages, s)) notFound();
  if (Object.hasOwn(info, s))
    return (
      <>
        <h1>{pages[s]}</h1>
        <Info name={s} />
      </>
    );
  if (["forgot", "reset", "verify", "contact"].includes(s))
    return (
      <>
        <h1>{pages[s]}</h1>
        <MailForm mode={s} />
      </>
    );
  return (
    <>
      <h1>{pages[s]}</h1>
      {s === "practice" && (
        <div className="row mb-6">
          <Link className="secondary" href="/drills">
            Mixed practice
          </Link>
          <Link className="primary" href="/challenges">
            Coding challenges · Run test cases →
          </Link>
        </div>
      )}
      {s === "courses" ? (
        <Catalog />
      ) : s === "roadmap" ? (
        courses.map(
          ([id, n, d], i) =>
            allowed.includes(id) && (
              <Link key={id} className="entry panel" href={"/courses/" + id}>
                <Badge i={i} />
                <div>
                  <strong>
                    {i + 1}. {n}
                  </strong>
                  <p>{d}</p>
                </div>
              </Link>
            ),
        )
      ) : s === "playground" ? (
        <Lab />
      ) : (
        <List mode={s} />
      )}
    </>
  );
}
