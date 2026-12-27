"use client";
import { useEnrollment } from "../enrollment";
import { courses } from "../public-data";
import Link from "next/link";
import { post, useStudent } from "../shell";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CloudUpload,
  Eye,
  EyeOff,
  GraduationCap,
  Library,
  LogOut,
  Mail,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import styles from "./account.module.css";

export default function Account() {
  const { allowed, lessons } = useEnrollment();
  const { email, importGuest, status, data, verified, admin } = useStudent();
  const [register, toggle] = useState(false),
    [error, report] = useState(""),
    [busy, set] = useState(false),
    [visible, reveal] = useState(false);
  async function submit(form?: FormData) {
    set(true);
    report("");
    try {
      const res = await post({
        action: email ? "logout" : register ? "register" : "login",
        ...Object.fromEntries(form || []),
      });
      if (res.error) report(res.error);
      else location.reload();
    } catch {
      report("Connection failed. Please retry.");
    } finally {
      set(false);
    }
  }
  if (!email)
    return (
      <div className={styles.auth}>
        <div className={styles.art}>
          <GraduationCap size={42} />
          <h2>
            Learn at your
            <br />
            own pace.
          </h2>
          <p>Keep your courses, projects and notes together across devices.</p>
          <div aria-hidden className={styles.editor}>
            <b>●　●　●</b>
            <pre>
              <span>const</span> learner = {"{"}
              {"\n"} goal: <em>&quot;Build something&quot;</em>,{"\n"} progress:{" "}
              <em>&quot;One lesson at a time&quot;</em>
              {"\n"}
              {"}"};
            </pre>
          </div>
        </div>
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <div>
            <small>LEARNORA</small>
            <h1>{register ? "Join Learnora" : "Welcome back"}</h1>
            <p>
              {register
                ? "Create a profile for your assigned courses."
                : "Sign in to continue learning."}
            </p>
          </div>
          <div>
            <label htmlFor="email">Email</label>
            <div className={styles.field}>
              <Mail size={18} />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            </div>
          </div>
          <div>
            <div className="row justify-between">
              <label htmlFor="pwd">Password</label>
              {!register && <Link href="/forgot">Forgot password?</Link>}
            </div>
            <div className={styles.field}>
              <LockKeyhole size={18} />
              <input
                id="pwd"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                required
                minLength={10}
                maxLength={128}
                placeholder={
                  register ? "10–128 characters" : "Enter your password"
                }
              />
              <button
                type="button"
                aria-label={visible ? "Hide characters" : "Show characters"}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait…" : register ? "Register" : "Sign in"}
            <ArrowRight size={18} />
          </button>
          <p className="text-center">
            {register ? "Already registered?" : "New to Learnora?"}{" "}
            <button
              type="button"
              onClick={() => {
                toggle(!register);
                reveal(false);
                report("");
              }}
            >
              {register ? "Back to sign in" : "Create account"}
            </button>
          </p>
        </form>
      </div>
    );
  return (
    <div className={styles.account}>
      <div className="row justify-between">
        <h1>My account</h1>
        <button
          className="secondary"
          onClick={() => submit()}
          disabled={busy || status === "Saving…"}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className={styles.profile}>
        <div className={styles.avatar}>{email[0].toUpperCase()}</div>
        <div className="min-w-0 grow">
          <small>{admin ? "ADMINISTRATOR" : "LEARNER"}</small>
          <h2>{email}</h2>
        </div>
        {verified ? (
          <span className="row">
            <CheckCircle2 size={18} />
            Email verified
          </span>
        ) : (
          <Link href="/verify" className="secondary">
            <Mail size={17} />
            Verify email
          </Link>
        )}
      </div>
      <div className={styles.columns}>
        <section className="panel">
          <div className="row">
            <BookOpen size={20} />
            <h2>My courses</h2>
          </div>
          {allowed.length ? (
            courses.map(([id, name, , color], i) => {
              if (!allowed.includes(id)) return null;
              const rows = lessons.filter((l) => l.course === i),
                done = rows.filter((l) => data[l.id]).length;
              return (
                <Link key={id} className={styles.item} href={"/courses/" + id}>
                  <div className="grow">
                    <div className="row justify-between">
                      <strong>{name}</strong>
                      <p>
                        {done} / {rows.length} lessons
                      </p>
                    </div>
                    <progress
                      className="w-full h-2"
                      style={{ accentColor: color }}
                      value={done}
                      max={rows.length}
                    />
                  </div>
                  <ChevronRight size={18} />
                </Link>
              );
            })
          ) : (
            <div className={styles.empty}>
              <GraduationCap size={38} />
              <h3>No courses assigned yet</h3>
              <p>
                Share your account email with your administrator. Refresh once
                they assign your courses.
              </p>
              <button className="secondary" onClick={() => location.reload()}>
                Refresh courses
              </button>
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Account tools</h2>
          <Link className={styles.item} href="/library">
            <Library size={18} />
            Community library
            <ChevronRight className="ml-auto" size={16} />
          </Link>
          {admin && (
            <Link className={styles.item} href="/admin">
              <ShieldCheck size={18} />
              Admin Dashboard
              <ChevronRight className="ml-auto" size={16} />
            </Link>
          )}
          <div className={styles.item}>
            <CloudUpload size={20} />
            <div>
              <strong>Browser data</strong>
              <p className="my-2">
                Copy guest notes, bookmarks and progress for assigned courses.
                Existing work stays unchanged.
              </p>
              <button className="secondary" onClick={importGuest}>
                Import guest work
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
