"use client";
import { useStudent } from "./shell";
import { MailCheck } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
export default function MailForm({ mode }: { mode: string }) {
  const { email, verified } = useStudent();
  const [done, finish] = useState(false);
  const token = useSyncExternalStore(
      subscribe,
      () => location.hash.slice(1),
      () => "",
    ),
    [message, report] = useState(""),
    [busy, lock] = useState(false);

  const action = mode === "verify" && token ? "confirm" : mode;
  return (
    <article className="panel" style={{ maxWidth: 520, margin: "32px auto" }}>
      {mode === "verify" && (
        <>
          <MailCheck size={36} color="var(--accent)" />
          <h2>
            {done
              ? "Email verified"
              : token
                ? "Confirm your email"
                : verified
                  ? "Your email is verified"
                  : "Verify your email"}
          </h2>
          {!done && !token && !verified && (
            <p>
              {email
                ? "Send a link to " +
                  email +
                  ". Open it within 30 minutes and select Confirm email."
                : "Sign in to request a verification link."}
            </p>
          )}
        </>
      )}
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          lock(true);
          try {
            const result = await (
              await fetch("/api/mail", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action,
                  token,
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                }),
              })
            ).json();
            report(result.message || result.error);
            if (action === "confirm" && result.invalidLink) {
              window.history.replaceState(null, "", "/verify");
              window.dispatchEvent(new Event("hashchange"));
              report(
                verified
                  ? "Your signed-in account is already verified."
                  : result.error,
              );
            }
            if (action === "confirm" && result.message) {
              finish(true);
              window.history.replaceState(null, "", "/verify");
            }
          } catch {
            report("Could not reach the server.");
          } finally {
            lock(false);
          }
        }}
      >
        {(action === "contact" || action === "forgot") && (
          <label>
            Email <input required name="email" type="email" />
          </label>
        )}
        {action === "contact" && (
          <label>
            How can we help?
            <textarea
              required
              rows={6}
              name="message"
              minLength={5}
              maxLength={3000}
            />
          </label>
        )}
        {action === "reset" && (
          <label>
            New password{" "}
            <input
              required
              type="password"
              name="password"
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
            />
          </label>
        )}
        {(mode !== "verify" || (!done && (token || (!verified && email)))) && (
          <button disabled={busy} className="primary">
            {
              (
                {
                  reset: "Set password",
                  confirm: "Confirm email",
                  verify: "Send verification link",
                  contact: "Send message",
                  forgot: "Request reset link",
                } as Record<string, string>
              )[action]
            }
          </button>
        )}
        <p role="status">{message}</p>
      </form>
      <form action="/account" className="mt-3">
        <button className="secondary">Return to account</button>
      </form>
    </article>
  );
}

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
