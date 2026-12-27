"use client";
import { useState, useEffect, useRef } from "react";
import { useStudent } from "../shell";
import Editor, { loader } from "@monaco-editor/react";
loader.config({ paths: { vs: "/vendor/vs" } });
const problems = [
  {
    title: "Free shipping",
    brief: "Return 10 for orders under 100 and 0 for all other amounts.",
    starter: "function solve(amount){\n  return 10\n}",
    hint: "Compare using >= so that exactly 100 qualifies.",
    answer: "function solve(amount){return amount>=100?0:10}",
    cases: [
      [0, 10],
      [99, 10],
      [100, 0],
      [125, 0],
    ],
  },
  {
    title: "Total the basket",
    brief:
      "Return the total of an array of prices. An empty basket costs zero.",
    starter: "function solve(prices){\n  return prices.length\n}",
    hint: "Start the running total at zero before the loop.",
    answer: "function solve(prices){return prices.reduce((sum,n)=>sum+n,0)}",
    cases: [
      [[], 0],
      [[1, 2, 3], 6],
      [[7], 7],
      [[10, 10, 0], 20],
    ],
  },
  {
    title: "Unique tags",
    brief:
      "Trim and lowercase each tag. Remove blank tags and duplicates while preserving first occurrence order.",
    starter: "function solve(tags){\n  return tags\n}",
    hint: "Normalize first. A Set preserves insertion order.",
    answer:
      "function solve(tags){return [...new Set(tags.map(t=>t.trim().toLowerCase()).filter(Boolean))]}",
    cases: [
      [[], []],
      [
        ["Tea", " TEA ", "coffee"],
        ["tea", "coffee"],
      ],
      [
        ["", "   ", "B", "a", "b"],
        ["b", "a"],
      ],
    ],
  },
  {
    title: "Longest word",
    brief:
      "Return the first longest word from a space-separated sentence. Ignore extra spaces and return an empty string if no words exist.",
    starter: "function solve(text){\n  return text\n}",
    hint: "Replace the leader only when the new length is strictly greater.",
    answer:
      'function solve(text){return text.split(" ").reduce((a,b)=>b.length>a.length?b:a,"")}',
    cases: [
      ["", ""],
      ["  many   paths go home ", "paths"],
      ["red sky", "red"],
      ["a bb ccc", "ccc"],
    ],
  },
  {
    title: "Running balance",
    brief:
      "Return the balance after each transaction starting at zero. Negative values are withdrawals.",
    starter: "function solve(changes){\n  return []\n}",
    hint: "Each result includes all earlier changes and the current one.",
    answer: "function solve(changes){let n=0; return changes.map(x=>n+=x)}",
    cases: [
      [[], []],
      [
        [10, -3, 5],
        [10, 7, 12],
      ],
      [
        [-4, 4],
        [-4, 0],
      ],
      [
        [1, 1, 1],
        [1, 2, 3],
      ],
    ],
  },
];
function Task({ i }: { i: number }) {
  const p = problems[i],
    { data, dark, save } = useStudent();
  const [code, edit] = useState(p.starter),
    [status, set] = useState(""),
    [results, show] = useState<string[]>([]);

  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);
  function run() {
    stop.current();
    show([]);
    set("Running checks…");
    const nonce = crypto.randomUUID();
    const box = document.createElement("iframe");
    box.hidden = true;
    box.sandbox.add("allow-scripts");
    const inputs = p.cases.map((c) => c[0]);
    const script =
      'self.onmessage=({data})=>{try{const solve=new Function(data.source+"\\nreturn solve")(); const values=data.inputs.map(x=>JSON.stringify(solve(x))?.slice(0,2000)??"undefined"); self.postMessage({values})}catch(e){self.postMessage({error:String(e).slice(0,300)})}}';
    const json = (x: unknown) => JSON.stringify(x).replaceAll("<", "\\u003c");
    box.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; worker-src blob:; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'"><script>
const w=new Worker(URL.createObjectURL(new Blob([${json(script)}],{type:"text/javascript"})))
w.onmessage=e=>{parent.postMessage({nonce:${json(nonce)},result:e.data},"*");w.terminate()}
w.onerror=()=>parent.postMessage({nonce:${json(nonce)},result:{error:"Execution failed"}},"*")
w.postMessage({source:${json(code)},inputs:${json(inputs)}})
setTimeout(()=>w.terminate(),1500)
</script>`;
    function receive(e: MessageEvent) {
      if (e.source !== box.contentWindow || e.data?.nonce !== nonce) return;
      stop.current();
      const r = e.data.result;
      if (
        !Array.isArray(r?.values) ||
        r.values.length !== inputs.length ||
        !r.values.every((s: unknown) => typeof s === "string")
      ) {
        set(typeof r?.error === "string" ? r.error : "No result");
        return;
      }
      const values: string[] = r.values;
      show(values);
      set(
        values.filter((v, j) => v === JSON.stringify(p.cases[j][1])).length +
          " of " +
          inputs.length +
          " passed",
      );
    }
    const timer = setTimeout(() => {
      stop.current();
      set("Time limit reached. Check your loop and return statement.");
    }, 2200);
    stop.current = () => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      box.remove();
    };
    window.addEventListener("message", receive);
    document.body.append(box);
  }
  return (
    <article className="panel">
      <h2>{p.title}</h2>
      <p>{p.brief}</p>
      <details>
        <summary>Hint</summary>
        {p.hint}
      </details>
      <Editor
        height="200px"
        language="javascript"
        value={code}
        onChange={(s) => {
          stop.current();
          edit(s ?? "");
          show([]);
          set("");
        }}
        theme={dark ? "vs-dark" : "light"}
        options={{ minimap: { enabled: false }, wordWrap: "on" }}
      />
      <div className="row my-4">
        <button className="primary" onClick={run}>
          Run tests
        </button>
        <button
          className="secondary"
          onClick={() => save("codeproject-kata-" + i, code)}
        >
          Save draft
        </button>
        {data["codeproject-kata-" + i] != null && (
          <button
            onClick={() => {
              stop.current();
              edit(data["codeproject-kata-" + i]);
              set("");
              show([]);
            }}
          >
            Restore
          </button>
        )}
      </div>
      <p role="status">{status}</p>
      {p.cases.map(([input, expected], j) => (
        <pre key={j}>
          {JSON.stringify(input)} → {JSON.stringify(expected)}
          {results.length
            ? " · " +
              (results[j] === JSON.stringify(expected)
                ? "Pass"
                : "Got " + results[j])
            : ""}
        </pre>
      ))}
      <details>
        <summary>Show solution</summary>
        <pre>{p.answer}</pre>
      </details>
    </article>
  );
}
export default function Challenges() {
  const [i, choose] = useState(0);
  return (
    <>
      <h1>Coding challenges</h1>
      <p>
        Write a JavaScript function named solve. Your code runs locally with a
        time limit.
      </p>
      <select
        aria-label="Challenge"
        className="my-5"
        value={i}
        onChange={(e) => choose(+e.target.value)}
      >
        {problems.map((p, j) => (
          <option key={j} value={j}>
            {p.title}
          </option>
        ))}
      </select>
      <Task key={i} i={i} />
    </>
  );
}
