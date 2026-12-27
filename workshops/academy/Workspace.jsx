import React, { useEffect, useState } from "react";
export default function Workspace({ request, user }) {
  const [units, set] = useState([]),
    [error, report] = useState("");
  async function refresh() {
    set(await request("items"));
  }
  useEffect(() => {
    refresh().catch((e) => report(e.message));
  }, []);
  async function submit(method, data, form) {
    try {
      report("");
      await request("items", method, data);
      form?.reset();
      await refresh();
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <div className="panel">
        <strong>
          {units.filter((u) => u.complete).length} of {units.length} lessons
          passed
        </strong>
        <progress
          value={units.filter((u) => u.complete).length}
          max={units.length || 1}
        />
        <details open={!units.length}>
          <summary>Publish a lesson</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(
                "POST",
                Object.fromEntries(new FormData(e.target)),
                e.target,
              );
            }}
          >
            <label>
              Title
              <input name="title" required />
            </label>
            <label>
              Explanation
              <textarea name="body" required />
            </label>
            <label>
              Question
              <input name="question" required />
            </label>
            <label>
              Expected answer
              <input name="answer" required />
            </label>
            <button>Publish</button>
          </form>
        </details>
      </div>
      {error && <p role="alert">{error}</p>}
      {units.map((u) => (
        <article key={u._id}>
          <small>By {u.owner}</small>
          <h2>{u.title}</h2>
          <p>{u.body}</p>
          {u.complete ? (
            <strong>Passed</strong>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(
                  "PATCH",
                  { id: u._id, answer: new FormData(e.target).get("answer") },
                  e.target,
                );
              }}
            >
              <label>
                {u.question}
                <input name="answer" required />
              </label>
              <button>Check</button>
            </form>
          )}
          {u.owner === user && (
            <p>
              {u.count} passed ·{" "}
              <button
                className="quiet"
                onClick={() => {
                  if (confirm("Remove lesson?"))
                    submit("DELETE", { id: u._id });
                }}
              >
                Delete
              </button>
            </p>
          )}
        </article>
      ))}
    </>
  );
}
