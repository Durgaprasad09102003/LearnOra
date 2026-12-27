"use client";
import { useEnrollment } from "./enrollment";
import type { Lesson } from "./data";
import Editor, { loader } from "@monaco-editor/react";
import { projectZip } from "./export";
import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { courses } from "./public-data";
import { useStudent } from "./shell";
loader.config({ paths: { vs: "/vendor/vs" } });
import { preview } from "./preview";
function Workspace({ lesson: l }: { lesson: Lesson }) {
  const { data, save, dark } = useStudent(),
    key = "code" + l.id;
  const [full, expand] = useState(false),
    [copied, copy] = useState(false);
  const main = ["index.html", "style.css", "index.js", "App.jsx"][l.course];
  const initial: Record<string, string> = { [main]: l.code };
  if (l.course !== 0)
    initial["index.html"] =
      l.course === 1 ? '<div class="card">Inside the card</div>' : "";
  if (l.course !== 1) initial["style.css"] = "";
  if (l.course !== 2) initial["helpers.js"] = "";
  const [files, setFiles] = useState(initial),
    [file, select] = useState(main);
  const code = files[file];
  const snapshot = JSON.stringify(files);
  function restore() {
    try {
      const parsed = JSON.parse(data[key]);
      if (Object.keys(initial).every((k) => typeof parsed[k] === "string")) {
        setFiles(
          Object.fromEntries(Object.keys(initial).map((k) => [k, parsed[k]])),
        );
        return;
      }
    } catch {}
    setFiles({ ...initial, [main]: data[key] });
  }
  function download() {
    const zip = projectZip(
      files,
      l.course,
      l.id.startsWith("project-campus-html-"),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([new Uint8Array(zip)], { type: "application/zip" }),
    );
    a.download = l.id + ".zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  const [html, run] = useState(""),
    [rev, bump] = useState(0);
  return (
    <div className={full ? "panel lab expanded" : "panel lab"}>
      <div className="row">
        {Object.keys(files).map((f) => (
          <button
            key={f}
            className={f === file ? "primary" : "secondary"}
            onClick={() => select(f)}
          >
            {f}
          </button>
        ))}
        <button
          className="primary"
          onClick={() => {
            run(
              preview(
                l.course,
                files[main],
                files["style.css"] || "",
                files["index.html"] || "",
                files["helpers.js"] || "",
              ),
            );
            bump(rev + 1);
          }}
        >
          <Play size={16} />
          Run
        </button>
        <button
          className="secondary"
          onClick={() => {
            setFiles(initial);
            select(main);
            run("");
          }}
        >
          <RotateCcw size={14} />
          Reset
        </button>
        <button className="secondary" onClick={() => save(key, snapshot)}>
          {data[key] === snapshot ? "Saved" : "Save"}
        </button>
        {data[key] != null && <button onClick={restore}>Restore</button>}
      </div>
      <div className="row">
        <button className="secondary" onClick={() => expand(!full)}>
          {full ? "Exit fullscreen" : "Fullscreen"}
        </button>
        <button
          className="secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            copy(true);
            setTimeout(() => copy(false), 1600);
          }}
        >
          {copied ? "Copied" : "Copy code"}
        </button>
        <a
          download={file}
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)}
        >
          Download
        </a>
        <button onClick={download}>Download ZIP</button>
      </div>
      <Editor
        height={full ? "45vh" : "260px"}
        theme={dark ? "vs-dark" : "light"}
        language={
          file.endsWith(".html")
            ? "html"
            : file.endsWith(".css")
              ? "css"
              : "javascript"
        }
        value={code}
        onChange={(x) => setFiles((prev) => ({ ...prev, [file]: x ?? "" }))}
        options={{
          minimap: { enabled: false },
          wordWrap: "on",
          fontSize: 14,
          scrollBeyondLastLine: false,
          automaticLayout: true,
        }}
      />
      <strong>Preview & console</strong>
      {html ? (
        <iframe
          key={rev}
          title="Preview"
          sandbox="allow-scripts allow-forms"
          srcDoc={html}
        />
      ) : (
        <p>Run the code to see your result here.</p>
      )}
    </div>
  );
}
export default function Lab({ lesson }: { lesson?: Lesson }) {
  const { lessons, allowed } = useEnrollment();
  const [i, choose] = useState(lessons[0]?.course ?? 0),
    l =
      lesson ||
      lessons.find(
        (item) =>
          item.id === ["structure", "spacing", "totals", "why-react"][i],
      );
  if (!l)
    return (
      <p>
        The playground needs an assigned HTML, CSS, JavaScript or React course.
      </p>
    );
  return (
    <>
      {!lesson && (
        <select
          aria-label="Language"
          onChange={(e) => choose(Number(e.target.value))}
        >
          {courses.slice(0, 4).map(
            (c, j) =>
              allowed.includes(c[0]) && (
                <option key={c[0]} value={j}>
                  {c[1]}
                </option>
              ),
          )}
        </select>
      )}
      <Workspace key={l.id} lesson={l} />
    </>
  );
}
