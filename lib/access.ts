import { generalKey, progressKeys } from "../app/progress-keys";
import { cache } from "react";
import { cookies } from "next/headers";
import { connect, User, sessionFilter } from "./db";
import { courses, lessons } from "../app/data";
import projects from "../content/projects.json";
import workshops from "../content/workshops.json";

export function grants(
  user?: { role?: string; allowedCourses?: unknown } | null,
) {
  const ids = user?.allowedCourses;
  return courses
    .map(([id]) => id)
    .filter(
      (id) =>
        user?.role === "admin" || (Array.isArray(ids) && ids.includes(id)),
    );
}

export const enrollment = cache(async () => {
  const token = (await cookies()).get("learnora")?.value;
  let allowed: string[] = [];
  if (token) {
    await connect();
    const user = await User.findOne(sessionFilter(token), "role allowedCourses")
      .lean()
      .exec();
    allowed = grants(
      user as { role?: string; allowedCourses?: unknown } | null,
    );
  }
  const visible = ({ course }: { course: number }) =>
    allowed.includes(courses[course][0]);
  return {
    allowed,
    lessons: lessons.filter(visible),
    projects: projects.filter(visible),
    workshops: workshops.filter(visible),
  };
});

const keys = progressKeys({ lessons, projects, workshops });
export function progressCourse(key: string) {
  return generalKey(key) ? null : keys.get(key);
}
