"use client";
import { generalKey, progressKeys } from "./progress-keys";
import { useEnrollment } from "./enrollment";

import {
  ShieldCheck,
  Folders,
  Wrench,
  Library,
  ClipboardCheck,
  MessagesSquare,
  LayoutDashboard,
  BookOpen,
  House,
  Map,
  CodeXml,
  Bookmark,
  PanelTop,
  ChartNoAxesColumn,
  Sun,
  Moon,
  Search,
  Menu,
  X,
  ArrowUpRight,
  GraduationCap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, createContext, useContext, useRef } from "react";
import { courses, path } from "./public-data";
export async function post(body: object) {
  return (
    await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: JSON.stringify(body).length < 15000,
    })
  ).json();
}

import resources from "../content/resources.json";
import { modulesFor } from "./public-data";
const nav = [
  ["Home", "/", House],
  ["Courses", "/courses", BookOpen],
  ["Roadmap", "/roadmap", Map],
  ["Practice", "/practice", PanelTop],
  ["Playground", "/playground", CodeXml],
  ["Projects", "/projects", Folders],
  ["Mock tests", "/assessments", ClipboardCheck],
  ["Interview", "/interview", MessagesSquare],
  ["Resources", "/resources", Library],
  ["Tools", "/tools", Wrench],
  ["Dashboard", "/dashboard", LayoutDashboard],
  ["My progress", "/progress", ChartNoAxesColumn],
  ["Bookmarks", "/bookmarks", Bookmark],
] as const;
function useSearchIndex() {
  const { projects, workshops, allowed, lessons } = useEnrollment();
  return [
    ["Mixed practice", "/drills"],
    ["Practice certificates", "/certificates"],
    ["Coding challenges", "/challenges"],
    ["Community library", "/library"],
    ["My account", "/account"],
    ["About Learnora", "/about"],
    ["Contact", "/contact"],
    ["FAQ", "/faq"],
    ["Privacy", "/privacy"],
    ["Terms", "/terms"],
    ...nav.map(([n, u]) => [n, u]),
    ...courses
      .filter(([id]) => allowed.includes(id))
      .map(([id, n]) => [n, "/courses/" + id]),
    ...lessons.map((l) => [l.title, path(l)]),
    ...lessons.map((l) => [l.question, path(l) + "#quiz"]),
    ...[...projects, ...workshops].map((p) => [p.title, "/projects/" + p.id]),
    ...resources.map(([n], i) => [n + " reference", "/resources#sheet-" + i]),
    ...courses.flatMap(([slug, n], i) =>
      (allowed.includes(slug) ? modulesFor(i) : []).map((m, j) => [
        n + " · " + m,
        "/courses/" + slug + "#module-" + (j + 1),
      ]),
    ),
  ];
}
function readGuest(): Record<string, string> {
  try {
    const obj = JSON.parse(localStorage.learnora || "{}");
    return Object.fromEntries(
      Object.entries<string>(obj).filter(([, v]) => typeof v === "string"),
    );
  } catch {
    return {};
  }
}
const Context = createContext({
  email: "",
  verified: false,
  admin: false,
  status: "",
  importGuest: () => {},
  data: {} as Record<string, string>,
  save: (() => {}) as (key: string, value: string) => void,
  dark: false,
});
export const useStudent = () => useContext(Context);
export default function Shell({ children }: { children: React.ReactNode }) {
  const [verified, setVerified] = useState(false),
    [admin, setAdmin] = useState(false);
  const [email, identify] = useState(""),
    [status, report] = useState("");
  const queue = useRef(Promise.resolve()),
    touched = useRef(false);
  const url = usePathname(),
    [open, set] = useState(false),
    [search, show] = useState(false),
    [query, q] = useState(""),
    [data, update] = useState<Record<string, string>>({});
  const [lastUrl, remember] = useState(url);
  if (lastUrl !== url) {
    remember(url);
    set(false);
    show(false);
    q("");
  }
  useEffect(() => {
    fetch("/api/account")
      .then((r) => r.json())
      .then((user) => {
        if (!user.email && !touched.current) update(readGuest());
        if (user.error) report(user.error + " · guest mode");
        else if (user.email) {
          if (touched.current) {
            report("Guest edits saved. Reload to switch to your account.");
            return;
          }
          identify(user.email);
          setVerified(!!user.verified);
          setAdmin(user.role === "admin");
          update(user.progress || {});
        }
      })
      .catch(() => {
        if (!touched.current) update(readGuest());
        report("Offline · guest mode");
      });
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        show(true);
      }
      if (e.key === "Escape") {
        show(false);
        set(false);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  function change(values: Record<string, string>) {
    touched.current = true;
    const next = { ...(email ? data : readGuest()), ...values };
    if (!email) {
      localStorage.learnora = JSON.stringify(next);
      update(next);
      return;
    }
    update(next);
    report("Saving…");
    const pending = queue.current
      .then(async () => {
        const response = await post({ action: "save", progress: next, email });
        if (queue.current === pending)
          report(response.error || "Saved to account");
      })
      .catch(() => report("Save failed · check connection"));
    queue.current = pending;
  }
  const assigned = useEnrollment();
  function importGuest() {
    const keys = progressKeys(assigned);
    const guest = readGuest();
    change(
      Object.fromEntries(
        Object.entries<string>(guest).filter(
          ([k]) => !(k in data) && (generalKey(k) || keys.has(k)),
        ),
      ),
    );
  }
  function save(k: string, v: string) {
    change({ [k]: v });
  }
  const dark = data.theme === "dark",
    results = useSearchIndex().filter(([name]) =>
      name.toLowerCase().includes(query.toLowerCase()),
    );
  return (
    <Context.Provider
      value={{ data, save, dark, email, verified, admin, status, importGuest }}
    >
      <div className={dark ? "site dark" : "site"}>
        {open && (
          <button
            aria-label="Close menu"
            className="shade"
            onClick={() => set(false)}
          />
        )}
        <aside className={open ? "open" : ""}>
          <Link href="/" className="logo">
            <BookOpen size={32} strokeWidth={2.6} />
            Learnora
          </Link>
          <nav>
            {nav.map(([name, href, I], i) => (
              <div key={href}>
                {i === 1 && admin && (
                  <Link
                    href="/admin"
                    onClick={() => set(false)}
                    className={url === "/admin" ? "active" : ""}
                  >
                    <ShieldCheck size={18} />
                    Admin Dashboard
                  </Link>
                )}
                {(i === 0 || i === 10) && (
                  <small>{i ? "MY LEARNING" : "EXPLORE"}</small>
                )}
                <Link
                  onClick={() => set(false)}
                  className={
                    (href === "/" ? url === "/" : url.startsWith(href))
                      ? "active"
                      : ""
                  }
                  href={href}
                >
                  <I size={19} />
                  {name}
                </Link>
              </div>
            ))}
          </nav>
          <Link className="guest" href="/account">
            <span>
              <GraduationCap />
            </span>
            <div>
              {email ? "My account" : "Guest learner"}
              <p>{email ? "Manage profile" : "Sign in or register"}</p>
            </div>
            <ArrowUpRight size={16} />
          </Link>
        </aside>
        <div className="workspace">
          <header>
            <button
              className="mobile"
              aria-label="Menu"
              onClick={() => set(true)}
            >
              <Menu />
            </button>
            <button className="search" onClick={() => show(true)}>
              <Search size={18} />
              Search Learnora…<kbd>Ctrl K</kbd>
            </button>
            <button
              aria-label="Toggle theme"
              onClick={() => save("theme", dark ? "light" : "dark")}
            >
              {dark ? <Sun /> : <Moon size={21} />}
            </button>
            <Link href="/playground" className="top">
              <CodeXml size={18} />
              Playground
            </Link>
          </header>
          {search && (
            <div className="shade" onClick={() => show(false)}>
              <section
                role="dialog"
                aria-label="Search Learnora"
                className="dialog panel"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="row">
                  <input
                    autoFocus
                    placeholder="Find courses and lessons…"
                    value={query}
                    onChange={(e) => q(e.target.value)}
                  />
                  <button aria-label="Close" onClick={() => show(false)}>
                    <X />
                  </button>
                </div>
                {results.map(([n, u]) => (
                  <Link key={u} onClick={() => show(false)} href={u}>
                    {n}
                  </Link>
                ))}
                {!results.length && "No matches"}
              </section>
            </div>
          )}
          <main>
            {status && (
              <div role="status" className="mb-3 text-sm">
                {status}
              </div>
            )}
            {children}
            <div className="row mt-12 text-sm print:hidden">
              {["library", "about", "faq", "contact", "privacy", "terms"].map(
                (n) => (
                  <Link className="capitalize" key={n} href={"/" + n}>
                    {n}
                  </Link>
                ),
              )}
            </div>
          </main>
        </div>
      </div>
    </Context.Provider>
  );
}
