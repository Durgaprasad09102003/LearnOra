"use client";
import { courses } from "./public-data";
import { useState, useEffect, useCallback } from "react";
import Markdown from "react-markdown";
import Link from "next/link";
const empty = {
  _id: "",
  kind: "Lesson",
  title: "",
  category: "",
  position: 1,
  body: "",
  published: false,
};
type Student = {
  allowedCourses?: string[];
  _id: string;
  email: string;
  role: string;
  disabled: boolean;
};
export default function Library({ admin = false }: { admin?: boolean }) {
  const [items, update] = useState<(typeof empty)[]>([]),
    [users, list] = useState<Student[]>([]),
    [form, edit] = useState(empty),
    [message, report] = useState("Loading…"),
    [busy, lock] = useState(false),
    [query, find] = useState("");
  const load = useCallback(async () => {
    try {
      const result = await (
        await fetch("/api/library" + (admin ? "?admin=1" : ""))
      ).json();
      report(result.error || "");
      update(result.entries || []);
      list(result.users || []);
    } catch {
      report("Unable to load the library.");
    }
  }, [admin]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/library" + (admin ? "?admin=1" : ""), {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((result) => {
        report(result.error || "");
        update(result.entries || []);
        list(result.users || []);
      })
      .catch(() => {
        if (!controller.signal.aborted) report("Unable to load the library.");
      });
    return () => controller.abort();
  }, [admin]);
  async function send(change: { action: string; [key: string]: unknown }) {
    lock(true);
    try {
      const result = await (
        await fetch("/api/library", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change),
        })
      ).json();
      if (result.error) {
        report(result.error);
        return;
      }
      if (change.action === "save") edit(empty);
      await load();
    } catch {
      report("Unable to save changes.");
    } finally {
      lock(false);
    }
  }
  if (message)
    return (
      <article>
        <h1>{admin ? "Admin Dashboard" : "Library"}</h1>
        <p>{message}</p>
        <button className="secondary" onClick={load}>
          Reload
        </button>
        <Link href="/account">Account</Link>
      </article>
    );
  const matching = items.filter((e) =>
    [e.kind, e.title, e.category, e.body]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <article>
      <h1>{admin ? "Admin Dashboard" : "Community library"}</h1>
      {admin && (
        <>
          <form
            className="panel grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              send({ ...form, action: "save", id: form._id || undefined });
            }}
          >
            <h2>{form._id ? "Edit entry" : "New entry"}</h2>
            <div className="row">
              <select
                aria-label="Content type"
                value={form.kind}
                onChange={(e) => edit({ ...form, kind: e.target.value })}
              >
                {[
                  "Course",
                  "Module",
                  "Lesson",
                  "Project",
                  "Question",
                  "Assessment",
                  "Resource",
                  "Announcement",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <label>
                Order{" "}
                <input
                  className="w-24"
                  type="number"
                  min="0"
                  max="10000"
                  required
                  value={form.position}
                  onChange={(e) => edit({ ...form, position: +e.target.value })}
                />
              </label>
            </div>
            <select
              aria-label="Course or collection"
              required={form.kind !== "Announcement"}
              value={form.category}
              onChange={(e) => edit({ ...form, category: e.target.value })}
            >
              <option value="">Select course (announcements are public)</option>
              {courses.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <input
              aria-label="Title"
              placeholder="Title"
              required
              maxLength={130}
              value={form.title}
              onChange={(e) => edit({ ...form, title: e.target.value })}
            />
            <textarea
              aria-label="Markdown content"
              rows={10}
              placeholder="Write Markdown with fenced code examples, exercises or answers…"
              required
              maxLength={50000}
              value={form.body}
              onChange={(e) => edit({ ...form, body: e.target.value })}
            />
            <details>
              <summary>Preview</summary>
              <h2>{form.title}</h2>
              <Markdown skipHtml disallowedElements={["img"]}>
                {form.body}
              </Markdown>
            </details>
            <label>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => edit({ ...form, published: e.target.checked })}
              />{" "}
              Published
            </label>
            <div className="row">
              <button className="primary" disabled={busy}>
                {form.published ? "Publish" : "Save draft"}
              </button>
              <button type="button" onClick={() => edit(empty)}>
                Clear
              </button>
            </div>
          </form>
          <details>
            <summary>Student accounts ({users.length})</summary>
            {users.map((u) => (
              <div className="row my-2" key={u._id}>
                {u.email}
                {u.role === "student" && (
                  <fieldset disabled={busy}>
                    <legend>Assigned courses</legend>
                    {courses.map(([id, name]) => (
                      <label className="mr-3" key={id}>
                        <input
                          type="checkbox"
                          checked={u.allowedCourses?.includes(id) ?? false}
                          onChange={(e) =>
                            send({
                              action: "assign",
                              id: u._id,
                              allowedCourses: e.target.checked
                                ? [...(u.allowedCourses ?? []), id]
                                : u.allowedCourses?.filter((x) => x !== id),
                            })
                          }
                        />{" "}
                        {name}
                      </label>
                    ))}
                  </fieldset>
                )}
                {u.role !== "admin" && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Change access for " + u.email + "?"))
                        send({
                          action: "suspend",
                          id: u._id,
                          disabled: !u.disabled,
                        });
                    }}
                  >
                    {u.disabled ? "Restore" : "Suspend"}
                  </button>
                )}
              </div>
            ))}
          </details>
        </>
      )}
      <input
        aria-label="Search library"
        className="w-full my-4"
        placeholder="Search library"
        value={query}
        onChange={(e) => find(e.target.value)}
      />
      {!matching.length && (
        <p>
          {items.length
            ? "No matching entries."
            : "No entries published here yet. "}
          <Link href="/courses">Browse courses</Link>
        </p>
      )}
      {matching.map((e) => (
        <section className="panel mb-4" key={e._id}>
          <small>
            {e.kind} · {e.category} {!e.published && "· Draft"}
          </small>
          <h2>{e.title}</h2>
          <Markdown skipHtml disallowedElements={["img"]}>
            {e.body}
          </Markdown>
          {admin && (
            <div className="row">
              <button
                className="secondary"
                onClick={() => {
                  edit(e);
                  window.scrollTo(0, 0);
                }}
              >
                Edit
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Delete " + e.title + " permanently?"))
                    send({ action: "delete", id: e._id });
                }}
              >
                Delete
              </button>
            </div>
          )}
        </section>
      ))}
    </article>
  );
}
