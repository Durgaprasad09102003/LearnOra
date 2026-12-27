"use client";
import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import { Lab } from "../actions";

const names = [
  "JSON formatter",
  "Color picker",
  "CSS gradient",
  "Box shadow",
  "Flexbox",
  "CSS Grid",
  "Regex tester",
  "Markdown preview",
];
function Regex({ pattern, text }: { pattern: string; text: string }) {
  const [result, show] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(
      new Blob(
        [
          `onmessage=({data:[pattern,text]})=>{try{const re=new RegExp(pattern,"gu");postMessage(Array.from(text.matchAll(re),m=>m.index+" → "+JSON.stringify(m[0])).slice(0,100).join("\\n")||"No matches")}catch(e){postMessage(e.message)}}`,
        ],
        { type: "text/javascript" },
      ),
    );
    const worker = new Worker(url);
    const timer = setTimeout(() => {
      worker.terminate();
      show("Time limit reached. Simplify the pattern.");
    }, 750);
    worker.onmessage = (e) => {
      clearTimeout(timer);
      show(e.data);
    };
    worker.postMessage([pattern, text]);
    return () => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
    };
  }, [pattern, text]);
  return <pre>{result}</pre>;
}
export default function Tools() {
  const [i, choose] = useState(0),
    [a, color] = useState("#5349ed"),
    [b, end] = useState("#36c7aa"),
    [angle, rotate] = useState(115),
    [x, offset] = useState(6),
    [blur, soft] = useState(15),
    [gap, space] = useState(12),
    [direction, dir] = useState("row"),
    [justify, align] = useState("space-between"),
    [columns, cols] = useState(3),
    [pattern, re] = useState("[0-9]+"),
    [text, write] = useState([
      '{"topic":"React","lessons":[1,2]}',
      "",
      "",
      "",
      "",
      "",
      "Order 42, item 36",
      "# Hello\n\nTry **bold** or a list.",
    ]),
    [copied, copy] = useState("");
  const value = text[i];
  let output = "";
  try {
    output =
      [
        i === 0 ? JSON.stringify(JSON.parse(value), null, 2) : "",
        "color: " + a + ";",
        "background: linear-gradient(" + angle + "deg, " + a + ", " + b + ");",
        "box-shadow: " + x + "px " + x + "px " + blur + "px " + a + ";",
        "display: flex; flex-direction: " +
          direction +
          "; justify-content: " +
          justify +
          "; gap: " +
          gap +
          "px;",
        "display: grid; grid-template-columns: repeat(" +
          columns +
          ", 1fr); gap: " +
          gap +
          "px;",
      ][i] || "";
  } catch (error) {
    output = String(error);
  }
  const range = (
    name: string,
    v: number,
    fn: (x: number) => void,
    min: number,
    max: number,
  ) => (
    <label>
      {name} · {v}
      <input
        className="block"
        type="range"
        min={min}
        max={max}
        value={v}
        onChange={(e) => fn(+e.target.value)}
      />
    </label>
  );
  return (
    <>
      <h1>Developer tools</h1>
      <div className="row my-5">
        {[...names, "Code playground"].map((name, j) => (
          <button
            key={name}
            className={i === j ? "primary" : "secondary"}
            onClick={() => choose(j)}
          >
            {name}
          </button>
        ))}
      </div>
      {i === 8 ? (
        <Lab />
      ) : (
        <section className="panel">
          <h2>{names[i]}</h2>
          <div className="row my-5">
            {i >= 1 && i <= 3 && (
              <label>
                {a}{" "}
                <input
                  type="color"
                  className="h-12 w-20"
                  value={a}
                  onChange={(e) => color(e.target.value)}
                />
              </label>
            )}
            {i === 2 && (
              <>
                <label>
                  {b}{" "}
                  <input
                    className="h-12 w-20"
                    type="color"
                    value={b}
                    onChange={(e) => end(e.target.value)}
                  />
                </label>
                {range("Angle", angle, rotate, 0, 360)}
              </>
            )}
            {i === 3 && (
              <>
                {range("Offset", x, offset, -20, 20)}
                {range("Blur", blur, soft, 0, 40)}
              </>
            )}
            {i === 4 && (
              <>
                {[
                  [
                    direction,
                    dir,
                    ["row", "column", "row-reverse", "column-reverse"],
                  ],
                  [
                    justify,
                    align,
                    ["center", "start", "end", "space-between", "space-around"],
                  ],
                ].map(([val, fn, opts], j) => (
                  <select
                    aria-label={j ? "Justify" : "Direction"}
                    key={j}
                    value={String(val)}
                    onChange={(e) => (fn as typeof dir)(e.target.value)}
                  >
                    {(opts as string[]).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ))}
              </>
            )}
            {i === 5 && range("Columns", columns, cols, 1, 5)}
            {(i === 4 || i === 5) && range("Gap", gap, space, 0, 20)}
            {i === 6 && (
              <label>
                Pattern /gu{" "}
                <input
                  maxLength={512}
                  value={pattern}
                  onChange={(e) => re(e.target.value)}
                />
              </label>
            )}
          </div>
          {[0, 6, 7].includes(i) && (
            <textarea
              aria-label="Input"
              rows={6}
              maxLength={20000}
              value={value}
              onChange={(e) =>
                write(text.map((v, j) => (i === j ? e.target.value : v)))
              }
            />
          )}
          {i === 6 ? (
            <Regex pattern={pattern} text={value} />
          ) : i === 7 ? (
            <article>
              <Markdown skipHtml disallowedElements={["img"]}>
                {value}
              </Markdown>
            </article>
          ) : (
            <>
              {i > 0 && i < 4 && (
                <div
                  className="rounded-xl m-8 h-36"
                  style={{
                    background:
                      i === 1
                        ? a
                        : i === 2
                          ? "linear-gradient(" +
                            angle +
                            "deg," +
                            a +
                            "," +
                            b +
                            ")"
                          : "white",
                    boxShadow: i === 3 ? output.slice(12, -1) : undefined,
                  }}
                />
              )}
              {i >= 4 && (
                <div
                  style={{
                    display: i === 4 ? "flex" : "grid",
                    flexDirection: direction as "row",
                    justifyContent: justify,
                    gridTemplateColumns: "repeat(" + columns + ", 1fr)",
                    gap,
                    minHeight: 200,
                    overflow: "auto",
                  }}
                >
                  {Array.from({ length: i === 4 ? 3 : 6 }, (_, j) => (
                    <div
                      className="rounded-lg bg-indigo-600 text-white p-3"
                      key={j}
                    >
                      {j + 1}
                    </div>
                  ))}
                </div>
              )}
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {output}
              </pre>
              <button
                className="secondary"
                onClick={async () => {
                  await navigator.clipboard.writeText(output);
                  copy(output);
                }}
              >
                {copied === output ? "Copied" : "Copy result"}
              </button>
            </>
          )}
        </section>
      )}
    </>
  );
}
