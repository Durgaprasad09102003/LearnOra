"use client";
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <article>
      <h1>Page unavailable</h1>
      <p>Try reloading this section.</p>
      <button className="primary" onClick={() => retry()}>
        Try again
      </button>
    </article>
  );
}
