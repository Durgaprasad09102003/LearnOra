import React, { useEffect, useState } from "react";
export default function Workspace({ request }) {
  const [links, set] = useState([]),
    [error, report] = useState("");
  useEffect(() => {
    request("items")
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  async function update(method, data, form) {
    try {
      await request("items", method, data);
      form?.reset();
      set(await request("items"));
      report("");
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <p>
        Short links are private to this account. Opening a link shows its full
        destination for review.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update("POST", Object.fromEntries(new FormData(e.target)), e.target);
        }}
      >
        <label>
          Destination
          <input
            type="url"
            required
            name="target"
            placeholder="https://example.org/reading"
          />
        </label>
        <button>Shorten</button>
      </form>
      <p role="alert">{error}</p>
      {links.map((l) => (
        <article key={l.code}>
          <a href={"/go/" + l.code}>
            {location.origin}/go/{l.code}
          </a>
          <p>{l.target}</p>
          <button onClick={() => update("DELETE", { code: l.code })}>
            Remove
          </button>
        </article>
      ))}
    </>
  );
}
