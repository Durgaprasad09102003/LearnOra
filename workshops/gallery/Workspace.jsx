import React, { useEffect, useState } from "react";
function Picture({ image }) {
  return (
    <svg role="img" aria-label={image.title} viewBox="0 0 300 180">
      <rect width="300" height="180" fill={image.sky} />
      <circle cx="175" cy="99" r="60" fill={image.sun} />
      <path d="M0 180V115L100 60L240 172L300 120V180Z" fill="#254354" />
      <path d="M0 180L178 152L300 95V180Z" fill="#182037" />
    </svg>
  );
}
export default function Workspace({ request }) {
  const [images, set] = useState([]),
    [error, report] = useState(""),
    [only, filter] = useState(false);
  const [draft, paint] = useState({
    title: "Daybreak",
    sky: "#fbb88c",
    sun: "#fff9da",
  });
  useEffect(() => {
    request("items")
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  async function send(method, data) {
    try {
      await request("items", method, data);
      set(await request("items"));
      report("");
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <section className="grid panel">
        <Picture image={draft} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send("POST", draft);
          }}
        >
          {Object.keys(draft).map((k) => (
            <label key={k}>
              {k}
              <input
                type={k === "title" ? "text" : "color"}
                style={{ height: 50 }}
                value={draft[k]}
                onChange={(e) => paint({ ...draft, [k]: e.target.value })}
              />
            </label>
          ))}
          <button>Save illustration</button>
        </form>
      </section>
      <button onClick={() => filter(!only)}>
        {only ? "All images" : "Favorites"}
      </button>
      <p role="alert">{error}</p>
      <div className="grid">
        {images
          .filter((i) => !only || i.star)
          .map((i) => (
            <article key={i._id}>
              <Picture image={i} />
              <h2>{i.title}</h2>
              <button
                onClick={() => send("PATCH", { id: i._id, star: !i.star })}
              >
                {i.star ? "Unfavorite" : "Favorite"}
              </button>
              <button
                className="quiet"
                onClick={() => send("DELETE", { id: i._id })}
              >
                Delete
              </button>
            </article>
          ))}
      </div>
    </>
  );
}
