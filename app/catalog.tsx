import { enrollment } from "../lib/access";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Map,
  Layers3,
  Signal,
} from "lucide-react";
import { courses, path } from "./data";
export function Badge({ i }: { i: number }) {
  const [, name, , color] = courses[i];
  return (
    <span className="badge" style={{ background: color + "18" }}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill={color}
        aria-label={name}
      >
        {i < 2 ? (
          <>
            <path d="M3 2H37L34 34L20 38L6 34Z" />
            <path
              fill="white"
              d={
                i
                  ? "M10 9h21l-2 21-9 3-9-3-.5-6h5l.2 2.5 4.3 1.3 4.4-1.3.5-5H13l-.5-5h13l.2-3H10Z"
                  : "M9 9h22l-.5 5H15l.4 3H30l-1.4 13-8.6 3-9-3-.5-6h5l.3 2.5L20 28l4-1.5.5-5H11Z"
              }
            />
          </>
        ) : i === 2 ? (
          <>
            <rect width="38" height="38" rx="4" />
            <text x="8" y="32" fontSize="20" fontWeight="800" fill="#181818">
              JS
            </text>
          </>
        ) : i === 3 ? (
          <>
            <circle cx="20" cy="20" r="3" />
            {[0, 60, 120].map((a) => (
              <ellipse
                key={a}
                transform={"rotate(" + a + " 20 20)"}
                cx="20"
                cy="20"
                rx="19"
                ry="7"
                stroke={color}
                strokeWidth="2"
                fill="none"
              />
            ))}
          </>
        ) : i === 4 ? (
          <>
            <circle cx="20" cy="20" r="19" />
            <path
              d="M13 29V11L30 35M27 11v13"
              stroke="white"
              strokeWidth="2.5"
            />
          </>
        ) : (
          <path d="M20 0Q-1 22 19 36L20 13L21 36Q40 22 20 0" />
        )}
      </svg>
    </span>
  );
}
export default async function Catalog({ home = false }: { home?: boolean }) {
  const { lessons, allowed } = await enrollment();
  return (
    <>
      {home && (
        <section className="hero">
          <div>
            <small>
              <Layers3 size={16} /> WEB DEVELOPMENT
            </small>
            <h1>
              Learn. Build. <em>Grow.</em>
            </h1>
            <p>
              Master full-stack development with step-by-step lessons, hands-on
              practice, and live code previews.
            </p>
            <div className="row">
              <Link
                className="primary"
                href={lessons.length ? path(lessons[0]) : "/account"}
              >
                {lessons.length ? "Start learning" : "My account"}{" "}
                <ArrowRight size={17} />
              </Link>
              <Link className="secondary" href="/roadmap">
                <Map size={17} />
                View roadmap
              </Link>
            </div>
          </div>
        </section>
      )}
      <div className="row heading">
        <h2>{home ? "Explore courses" : "My courses"}</h2>
        {home && (
          <Link href="/courses">
            View all courses <ArrowRight size={16} />
          </Link>
        )}
      </div>
      <div className="cards">
        {!allowed.length && (
          <div className="panel">
            <h3>No courses assigned yet</h3>
            <p>
              Sign in with your learner account. Your administrator assigns
              courses by email. Refresh this page after assignment.
            </p>
            <Link href="/account">My account →</Link>
          </div>
        )}
        {courses.map(([id, name, desc], i) => {
          if (!allowed.includes(id)) return null;
          const n = lessons.filter((l) => l.course === i).length;
          return (
            <Link key={id} className="panel course" href={"/courses/" + id}>
              <div className="row">
                <Badge i={i} />
                <ArrowUpRight size={20} />
              </div>
              <h3>{name}</h3>
              <p>{desc}</p>
              <footer>
                <Signal size={16} />
                {i < 4 ? "Beginner" : "Intermediate"}
                <BookOpen size={15} />
                {n ? n + " lesson" + (n > 1 ? "s" : "") : "Course plan"}
              </footer>
            </Link>
          );
        })}
      </div>
    </>
  );
}
