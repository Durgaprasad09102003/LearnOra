import React, { useState, useEffect } from "react";
export default function Workspace({ user, request }) {
  const [jobs, set] = useState([]),
    [error, report] = useState(""),
    [query, filter] = useState("");
  async function load() {
    set(await request("items"));
  }
  useEffect(() => {
    load().catch((e) => report(e.message));
  }, []);
  async function change(method, data, form) {
    try {
      report("");
      await request("items", method, data);
      form?.reset();
      await load();
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <details>
        <summary>Post a position</summary>
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            change(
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
            Location
            <input name="location" required />
          </label>
          <label>
            Description
            <textarea name="description" required />
          </label>
          <button>Publish</button>
        </form>
      </details>
      <label>
        Search jobs
        <input value={query} onChange={(e) => filter(e.target.value)} />
      </label>
      <button
        className="quiet"
        onClick={() => load().catch((e) => report(e.message))}
      >
        Refresh
      </button>
      {error && <p role="alert">{error}</p>}
      {jobs
        .filter((j) =>
          (j.title + " " + j.location)
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .map((j) => (
          <article key={j._id}>
            <h2>{j.title}</h2>
            <small>
              {j.location} · {j.closed ? "Closed" : "Open"}
            </small>
            <p>{j.description}</p>
            {j.owner === user ? (
              <>
                <h3>Applicants · {j.candidates.length}</h3>
                {j.candidates.map((c) => (
                  <p key={c.name}>
                    {c.name} · {c.letter}
                  </p>
                ))}
                {!j.closed && (
                  <button
                    onClick={() =>
                      change("PATCH", { action: "close", id: j._id })
                    }
                  >
                    Close position
                  </button>
                )}
              </>
            ) : j.candidates.length ? (
              <p>Application submitted</p>
            ) : (
              !j.closed && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    change(
                      "PATCH",
                      {
                        id: j._id,
                        letter: new FormData(e.target).get("letter"),
                      },
                      e.target,
                    );
                  }}
                >
                  <label>
                    Cover letter
                    <textarea required minLength={5} name="letter" />
                  </label>
                  <button>Apply</button>
                </form>
              )
            )}
          </article>
        ))}
    </>
  );
}
