"use client";
import React, { useEffect, useState, use } from "react";
import { request } from "../../../client.jsx";
export default function Destination({ params }) {
  const { code } = use(params);
  const [link, set] = useState(null),
    [status, report] = useState("Checking link…");
  useEffect(() => {
    request("items")
      .then((rows) => {
        const item = rows.find((row) => row.code === code);
        if (item) set(item);
        else report("Unknown or expired link.");
      })
      .catch(() => report("Sign in to the link owner's account first."));
  }, [code]);
  return (
    <main>
      <h1>Review destination</h1>
      {link ? (
        <article>
          <p>{link.target}</p>
          <a rel="noreferrer" href={link.target}>
            Continue to destination
          </a>
        </article>
      ) : (
        <p>{status}</p>
      )}
      <p>
        <a href="/">Back to my links</a>
      </p>
    </main>
  );
}
