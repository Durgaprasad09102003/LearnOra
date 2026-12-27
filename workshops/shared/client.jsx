"use client";
import React, { useState, useEffect } from "react";
import { project } from "./project.mjs";
import Workspace from "./Workspace.jsx";
export async function request(route, method = "GET", body = {}) {
  const response = await fetch("/api/" + route, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
export default function App() {
  const [name, identify] = useState(null),
    [message, report] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    request("session")
      .then((data) => identify(data.name))
      .catch((e) => {
        identify("");
        report(e.message);
      });
  }, []);
  async function authenticate(event) {
    event.preventDefault();
    const action = event.nativeEvent.submitter?.value || "login";
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    lock(true);
    report("");
    try {
      const result = await request(action, "POST", fields);
      identify(result.name || "");
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <main>
      <header>
        <div>
          <small>LEARNORA LAB</small>
          <h1>{project.title}</h1>
        </div>
        {name && (
          <form onSubmit={authenticate}>
            <strong>{name}</strong>{" "}
            <button value="logout" disabled={busy}>
              Sign out
            </button>
          </form>
        )}
      </header>
      {message && <p role="alert">{message}</p>}
      {name === null ? (
        <p>Opening…</p>
      ) : name ? (
        <Workspace user={name} request={request} />
      ) : (
        <form className="panel" onSubmit={authenticate}>
          <h2>Open your workspace</h2>
          <p>Use a fictional username and a unique practice password.</p>
          <label>
            Username
            <input
              name="name"
              required
              pattern={"[a-zA-Z0-9_\\-]{3,30}"}
              autoComplete="username"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={10}
              maxLength={128}
              autoComplete="current-password"
            />
          </label>
          <button value="login" disabled={busy}>
            Sign in
          </button>
          <button value="register" disabled={busy}>
            Register
          </button>
        </form>
      )}
    </main>
  );
}
