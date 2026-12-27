import React, { useEffect, useState } from "react";
export default function Workspace({ request, user }) {
  const [rows, set] = useState([]),
    [room, choose] = useState("General"),
    [status, report] = useState("Connecting"),
    [sending, lock] = useState(false);
  useEffect(() => {
    let generation = 0;
    const events = new EventSource("/api/events");
    function refresh() {
      const current = ++generation;
      request("items")
        .then((items) => {
          if (current === generation) set(items);
        })
        .catch((e) => report(e.message));
    }
    events.onopen = () => {
      report("Connected");
      refresh();
    };
    events.onmessage = refresh;
    events.onerror = () => report("Disconnected. Reconnecting…");
    return () => {
      generation++;
      events.close();
    };
  }, []);
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const text = new FormData(form).get("text");
    lock(true);
    try {
      await request("items", "POST", { text, room });
      form.reset();
      report("Connected");
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <label>
        Room
        <select value={room} onChange={(e) => choose(e.target.value)}>
          <option>General</option>
          <option>Study</option>
        </select>
      </label>
      <small>{status}</small>
      <section aria-live="polite">
        {rows
          .filter((m) => m.room === room)
          .map((m) => (
            <article key={m._id}>
              <strong>{m.author === user ? "You" : m.author}</strong> ·{" "}
              {new Date(m.createdAt).toLocaleTimeString()}
              <p>{m.text}</p>
            </article>
          ))}
      </section>
      <form onSubmit={send}>
        <label>
          Message
          <input name="text" maxLength={500} required disabled={sending} />
        </label>
        <button disabled={sending}>Send</button>
      </form>
      <p>All rooms are shared. The last 100 messages across rooms are shown.</p>
    </>
  );
}
