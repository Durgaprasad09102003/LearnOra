export const courses = [
  [
    "html",
    "HTML",
    "Structure web pages with meaningful elements, links and forms.",
    "#ed542c",
  ],
  [
    "css",
    "CSS",
    "Style responsive layouts with colors, spacing and grids.",
    "#2869e9",
  ],
  [
    "javascript",
    "JavaScript",
    "Bring pages to life with logic, events and data.",
    "#ffce22",
  ],
  [
    "react",
    "React.js",
    "Build interactive interfaces with reusable components.",
    "#04b4dc",
  ],
  [
    "nextjs",
    "Next.js",
    "Explore routing, rendering and server-side data in React.",
    "#151825",
  ],
  [
    "mern",
    "MERN Stack",
    "Connect React to Express, Node and MongoDB.",
    "#1aaa63",
  ],
];
import outline from "./outline.json";
export function modulesFor(i: number) {
  const offsets = [0, 9, 18, 29, 45, 55, 65];
  return outline.slice(offsets[i], offsets[i + 1]);
}
export function path(l: { course: number; id: string }) {
  return "/courses/" + courses[l.course][0] + "/" + l.id;
}
