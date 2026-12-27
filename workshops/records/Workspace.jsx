import React, { useEffect, useState } from "react";
import { project } from "./project.mjs";
const fields = project.fields;
function Input({ field, value }) {
  const attrs = { name: field.key, defaultValue: value, required: true };
  return (
    <label>
      {field.label}
      {field.options ? (
        <select {...attrs}>
          {field.options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...attrs} maxLength={6000} />
      ) : (
        <input
          {...attrs}
          type={field.type || "text"}
          min={field.type === "number" ? "0.01" : undefined}
          step={field.type === "number" ? "0.01" : undefined}
          maxLength={160}
        />
      )}
    </label>
  );
}
export default function Workspace({ request }) {
  const [rows, set] = useState(null),
    [selected, select] = useState(null),
    [error, report] = useState(""),
    [q, search] = useState(""),
    [busy, lock] = useState(false),
    [version, bump] = useState(0);
  async function read() {
    set(await request("items"));
  }
  useEffect(() => {
    read().catch((e) => report(e.message));
  }, []);
  async function write(method, body) {
    report("");
    lock(true);
    try {
      await request("items", method, body);
      select(null);
      bump((n) => n + 1);
      await read();
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.target));
    return selected
      ? write("PATCH", { id: selected._id, fields })
      : write("POST", fields);
  }
  const filtered = (rows || []).filter((row) =>
    Object.values(row.fields).some((v) =>
      String(v).toLowerCase().includes(q.trim().toLowerCase()),
    ),
  );
  const amount = fields.find((f) => f.type === "number");
  const total = amount
    ? filtered.reduce(
        (sum, row) => sum + Math.round(row.fields[amount.key] * 100),
        0,
      ) / 100
    : 0;
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <form
        key={selected ? selected._id : version}
        className="panel"
        onSubmit={submit}
      >
        <h2>
          {selected ? "Edit" : "New"} {project.noun}
        </h2>
        {fields.map((f) => (
          <Input field={f} key={f.key} value={selected?.fields[f.key]} />
        ))}
        <button disabled={busy}>{selected ? "Update" : "Save"}</button>
        {selected && (
          <button type="button" className="quiet" onClick={() => select(null)}>
            Cancel
          </button>
        )}
      </form>
      <label>
        Search records
        <input value={q} onChange={(e) => search(e.target.value)} />
      </label>
      <p>
        {rows === null ? "Loading…" : filtered.length + " matches"}{" "}
        {amount && " · " + amount.label + " total " + total.toFixed(2)}
      </p>
      {filtered.map((row) => (
        <article key={row._id}>
          <h2>{row.fields[fields[0].key]}</h2>
          {fields.slice(1).map((f) => (
            <p key={f.key}>
              <strong>{f.label}</strong> · {row.fields[f.key]}
            </p>
          ))}
          <button
            disabled={busy}
            onClick={() => {
              select(row);
              window.scrollTo(0, 0);
            }}
          >
            Edit
          </button>
          <button
            disabled={busy}
            className="quiet"
            onClick={() => {
              if (confirm("Delete this entry?"))
                write("DELETE", { id: row._id });
            }}
          >
            Delete
          </button>
        </article>
      ))}
    </>
  );
}
