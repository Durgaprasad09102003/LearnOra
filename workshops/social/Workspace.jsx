import React, { useEffect, useState } from "react";
export default function Workspace({ request, user }) {
  const [rows, set] = useState([]),
    [channel, choose] = useState("General"),
    [error, report] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    // A second open tab can publish new messages. Stop polling when the screen unmounts.
    let active = true,
      timer;
    async function poll() {
      try {
        const batch = await request("items");
        if (active) set(batch);
      } catch (e) {
        if (active) report(e.message);
      }
      if (active) timer = setTimeout(poll, 1500);
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  async function change(method, data, form) {
    lock(true);
    report("");
    try {
      await request("items", method, data);
      form?.reset();
      set(await request("items"));
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  function submit(e, id) {
    e.preventDefault();
    const text = new FormData(e.target).get("text");
    change(
      id ? "PATCH" : "POST",
      id ? { action: "comment", id, text } : { text, channel },
      e.target,
    );
  }
  const visible = rows.filter((r) => r.channel === channel);
  return (
    <>
      <label>
        Channel
        <select value={channel} onChange={(e) => choose(e.target.value)}>
          {["General", "React", "Careers"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <p>
        Shared with all registered users · Latest 100 messages across all
        channels · Refreshes every 1.5 seconds
      </p>
      <form className="panel" onSubmit={(e) => submit(e)}>
        <label>
          Message
          <textarea name="text" required maxLength={1200} />
        </label>
        <button disabled={busy}>Post</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!visible.length && <p>Start the discussion.</p>}
      {visible.map((r) => (
        <article key={r._id}>
          <strong>{r.author}</strong> · {new Date(r.createdAt).toLocaleString()}
          <p>{r.text}</p>
          <button
            disabled={busy}
            onClick={() =>
              change("PATCH", {
                id: r._id,
                action: r.likes.includes(user) ? "unlike" : "like",
              })
            }
          >
            {r.likes.includes(user) ? "Unlike" : "Like"} · {r.likes.length}
          </button>
          {r.author === user && (
            <button
              disabled={busy}
              className="quiet"
              onClick={() => change("DELETE", { id: r._id })}
            >
              Remove
            </button>
          )}
          {r.comments.map((c) => (
            <p key={c._id}>
              <strong>{c.author}</strong> · {c.text}
            </p>
          ))}
          <form onSubmit={(e) => submit(e, r._id)}>
            <label>
              Comment
              <input name="text" required maxLength={1200} />
            </label>
            <button disabled={busy}>Reply</button>
          </form>
        </article>
      ))}
    </>
  );
}
