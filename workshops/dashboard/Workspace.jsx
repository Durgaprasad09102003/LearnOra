import React, { useState, useEffect } from "react";
export default function Workspace({ request }) {
  const [{ admin, tickets }, set] = useState({ admin: false, tickets: [] });
  const [only, filter] = useState(false),
    [error, report] = useState("");
  useEffect(() => {
    request("items")
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  async function send(method, body, form) {
    try {
      await request("items", method, body);
      form?.reset();
      set(await request("items"));
      report("");
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <h2>{admin ? "Support desk" : "My support requests"}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send("POST", Object.fromEntries(new FormData(e.target)), e.target);
        }}
      >
        <label>
          Subject
          <input name="subject" minLength={3} required />
        </label>
        <button>Submit request</button>
      </form>
      <p role="alert">{error}</p>
      <p>
        {tickets.filter((t) => !t.done).length} open · {tickets.length} total
      </p>
      <button onClick={() => filter(!only)}>
        {only ? "Show all" : "Open only"}
      </button>
      {tickets
        .filter((t) => !only || !t.done)
        .map((t) => (
          <article key={t._id}>
            <small>
              {t.author} · {t.done ? "Resolved" : "Open"}
            </small>
            <p>{t.subject}</p>
            {admin && (
              <button
                onClick={() => send("PATCH", { id: t._id, done: !t.done })}
              >
                {t.done ? "Reopen" : "Resolve"}
              </button>
            )}
          </article>
        ))}
    </>
  );
}
