import { courses } from "./public-data";
type Item = { id: string; course: number };
export function progressKeys({
  lessons,
  projects,
  workshops,
}: {
  lessons: Item[];
  projects: Item[];
  workshops: Item[];
}) {
  const keys = new Map<string, string>();
  for (const l of lessons)
    for (const prefix of ["", "note", "quiz", "code", "star"])
      keys.set(prefix + l.id, courses[l.course][0]);
  for (const p of [...projects, ...workshops])
    for (const key of [
      "project-" + p.id,
      "codeproject-" + p.id + "-guide",
      "codeproject-" + p.id + "-challenge",
    ])
      keys.set(key, courses[p.course][0]);
  return keys;
}
export function generalKey(key: string) {
  return ["theme", "profile", "activity", "attempts"].includes(key);
}
