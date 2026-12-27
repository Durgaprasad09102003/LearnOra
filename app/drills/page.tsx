"use client";
import { useState } from "react";
import { useStudent } from "../shell";
const items = [
  {
    kind: "Multiple answers",
    question:
      "Which form controls contribute an entry when this form is submitted?",
    code: '<input name="city" value="Pune">\n<input name="id" disabled value="1">\n<input type="checkbox" name="alerts" checked>\n<input type="checkbox" name="ads">',
    options: ["city", "id", "alerts", "ads"],
    answer: "city|alerts",
    why: "A named text control and a checked checkbox contribute values. Disabled controls and unchecked checkboxes are skipped.",
  },
  {
    kind: "True or false",
    question: "A CSS margin is painted with the element’s background color.",
    options: ["True", "False"],
    answer: "False",
    why: "The background can cover the padding and border area. The margin still belongs to the surrounding layout.",
  },
  {
    kind: "Predict the output",
    question: "Enter the printed number.",
    code: "const xs=[2,4,6]\nconsole.log(xs.filter(n=>n>2).reduce((s,n)=>s+n,0))",
    answer: "10",
    why: "Filtering removes 2. The reducer adds 4 and 6 to zero.",
  },
  {
    kind: "Fill in the blank",
    question:
      "Complete the expression with an operator that keeps a zero fee but replaces null and undefined.",
    code: "const payable = fee ___ 50",
    answer: "??",
    why: "Nullish coalescing checks specifically for null and undefined. Logical OR would discard a zero fee.",
  },
  {
    kind: "Find the error",
    question: "Which line triggers an update while rendering?",
    code: "1  function Button(){\n2    const [n,set]=React.useState(0)\n3    return <button onClick={set(n+1)}>{n}</button>\n4  }",
    options: ["1", "2", "3", "4"],
    answer: "3",
    why: "The expression calls the setter immediately. Wrap it in a function to defer the call.",
  },
  {
    kind: "Debug the code",
    question:
      "Replace the handler with one that increments the pending count on a click.",
    code: "<button onClick={set(n+1)}>Add</button>",
    options: ["set(1)", "()=>set(v=>v+1)", "set(n++)"],
    answer: "()=>set(v=>v+1)",
    why: "The event receives a function and the setter receives a transformation of the pending value.",
  },
  {
    kind: "Complete the code",
    question: "Supply the missing method to register a GET route.",
    code: 'app.___("/health", (req,res)=>res.json({alive:true}))',
    answer: "get",
    why: "Express registers a route by HTTP method and path. The get method matches requests to this endpoint.",
  },
  {
    kind: "Scenario",
    question:
      "A signed-in student tries to edit a protected lesson. Their account is valid, but they have no editor permission. Which response is appropriate?",
    options: ["200", "401", "403", "500"],
    answer: "403",
    why: "The server recognizes the user but forbids the requested operation. A 401 response would indicate missing or invalid authentication.",
  },
];
export default function Drill() {
  const { save, data } = useStudent();
  const [i, move] = useState(0),
    [selected, pick] = useState<string[]>([]),
    [scores, record] = useState<boolean[]>([]);
  const item = items[i],
    graded = scores.length > i,
    score = scores.filter(Boolean).length;
  function check() {
    const value = item.options
      ? item.options.filter((o) => selected.includes(o)).join("|")
      : selected[0]?.trim();
    const next = [...scores, value === item.answer];
    record(next);
    if (next.length === items.length)
      save("activity", String(next.filter(Boolean).length));
  }
  return (
    <article>
      <h1>Mixed practice</h1>
      <p>
        Question {i + 1} of {items.length} · {score} correct{" "}
        {data.activity != null &&
          "· Last completed score " + data.activity + "/" + items.length}
      </p>
      <section className="panel">
        <small>{item.kind}</small>
        <h3>{item.question}</h3>
        {item.code && <pre>{item.code}</pre>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!graded && selected.length) check();
          }}
        >
          {item.options ? (
            item.options.map((o) => (
              <label className="entry" key={o}>
                <input
                  type={i === 0 ? "checkbox" : "radio"}
                  name="response"
                  disabled={graded}
                  checked={selected.includes(o)}
                  onChange={(e) =>
                    pick(
                      i === 0
                        ? e.target.checked
                          ? [...selected, o]
                          : selected.filter((v) => v !== o)
                        : [o],
                    )
                  }
                />
                {o}
              </label>
            ))
          ) : (
            <input
              aria-label="Answer"
              disabled={graded}
              value={selected[0] || ""}
              onChange={(e) => pick([e.target.value])}
            />
          )}
          {!graded && (
            <button disabled={!selected.length} className="primary my-4">
              Check answer
            </button>
          )}
        </form>
        {graded && (
          <>
            <p role="status">
              {scores[i] ? "Correct." : "Review this answer."} {item.why}
            </p>
            <button
              className="primary"
              onClick={() => {
                pick([]);
                if (i === items.length - 1) {
                  move(0);
                  record([]);
                } else move(i + 1);
              }}
            >
              {i === items.length - 1 ? "Retry practice" : "Next question"}
            </button>
          </>
        )}
      </section>
    </article>
  );
}
