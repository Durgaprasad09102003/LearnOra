export { courses, path, modulesFor } from "./public-data";
import hooks from "../content/hooks-basic.json";
import advanced from "../content/hooks-advanced.json";
import design from "../content/hooks-design.json";
import html from "../content/html.json";
import nextjs from "../content/nextjs.json";
import mern from "../content/mern.json";
import css from "../content/css.json";
import javascript from "../content/javascript.json";
import reactA from "../content/react-0.json";
import reactB from "../content/react-1.json";
import server from "../content/server.json";
const intro = [
  {
    course: 0,
    id: "structure",
    title: "Your first web page",
    task: "Add a second recipe step inside the ordered list.",
    hint: "Each step needs its own li element before </ol>.",
    code: "<main>\n  <h1>Lime water</h1>\n  <ol>\n    <li>Squeeze a lime.</li>\n  </ol>\n</main>",
    answer: "    <li>Add water.</li>\n  </ol>",
    replace: "  </ol>",
    question: "Which element keeps steps in sequence?",
    choices: ["ul", "ol", "h1"],
    correct: 1,
    why: "An ordered list gives each child item a position. A ul suits items that can be rearranged.",
  },
  {
    course: 1,
    id: "spacing",
    title: "Space inside a card",
    task: "Double the inner space without changing the outside gap.",
    hint: "Change padding, leaving margin alone.",
    code: ".card {\n  margin: 24px;\n  padding: 12px;\n  border: 2px solid indigo;\n  background: lavender;\n}",
    replace: "12px",
    answer: "24px",
    question: "Which space takes the card background?",
    choices: ["Padding", "Margin"],
    correct: 0,
    why: "Backgrounds paint through padding. Margin sits outside the border.",
  },
  {
    course: 2,
    id: "totals",
    title: "Calculate a basket total",
    task: "Apply a flat discount of 5 to the whole order.",
    hint: "Subtract once after multiplying.",
    code: "const price = 12;\nconst count = 3;\nconst total = price * count;\nconsole.log(total);",
    replace: "price * count",
    answer: "price * count - 5",
    question: "What does 12 * (3 - 1) produce?",
    choices: ["35", "24", "36"],
    correct: 1,
    why: "Parentheses group the subtraction first. Two items cost 24.",
  },
  {
    course: 3,
    id: "why-react",
    title: "Why React exists",
    task: "Show seats left out of ten alongside the count.",
    hint: "Use a second expression in braces. Derive both values from count.",
    code: "function App() {\n  const [count, setCount] = React.useState(0);\n  return <button onClick={() => setCount(c => c + 1)} disabled={count >= 10}>\n    Booked: {count}\n  </button>;\n}",
    replace: "Booked: {count}",
    answer: "Booked: {count} · Left: {10 - count}",
    question: "Which value needs to be remembered between clicks?",
    choices: [
      "Seats remaining and booked separately",
      "Only the booked count",
      "The button text",
    ],
    correct: 1,
    why: "Given capacity and bookings, remaining seats are determined. Duplicating the number creates another place for bugs.",
  },
  {
    course: 3,
    id: "components",
    title: "Thinking in components",
    task: "Add a second independent vote button for Mango.",
    hint: "Render Vote twice with different names.",
    code: 'function Vote({name}) {\n  const [votes, setVotes] = React.useState(0);\n  return <button onClick={() => setVotes(v => v + 1)}>\n    {name}: {votes}\n  </button>;\n}\nfunction App() {\n  return <div><Vote name="Lime" /></div>;\n}',
    replace: "</div>",
    answer: '<Vote name="Mango" /></div>',
    question: "After two Lime clicks, how many votes does Mango have?",
    choices: ["0", "1", "2"],
    correct: 0,
    why: "React associates each instance with its own position in the tree. Only Lime received an update.",
  },
];
export const lessons = [
  ...intro.map((x) => ({
    ...x,
    module: x.id === "spacing" ? 3 : x.id === "totals" ? 2 : 1,
  })),
  ...html,
  ...css,
  ...javascript,
  ...nextjs,
  ...mern,
  ...design.filter((l) => l.id === "hook-order"),
  ...reactA,
  ...reactB,
  ...hooks,
  ...advanced,
  ...design.filter((l) => l.id !== "hook-order"),
  ...server,
].sort((a, b) => a.course - b.course || a.module - b.module);
export type Lesson = (typeof lessons)[number];
