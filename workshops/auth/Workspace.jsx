import React, { useEffect, useState } from "react";
export default function Workspace({ user, request }) {
  const [info, set] = useState(null),
    [error, report] = useState("");
  useEffect(() => {
    request("items")
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  async function change(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data.next !== data.confirm) return report("The new passwords differ.");
    try {
      await request("items", "PATCH", data);
      location.reload();
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <section className="panel">
      <h2>Account · {user}</h2>
      {info && <p>Session ends {new Date(info.expires).toLocaleString()}</p>}
      <form onSubmit={change}>
        {["current", "next", "confirm"].map((k, i) => (
          <label key={k}>
            {["Current password", "New password", "Repeat new password"][i]}
            <input
              type="password"
              name={k}
              required
              minLength={10}
              maxLength={128}
              autoComplete={i ? "new-password" : "current-password"}
            />
          </label>
        ))}
        <button>Change password and sign out</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
