"use client";
import resources from "../../content/resources.json";
export default function Page() {
  return (
    <article>
      <div className="row justify-between">
        <h1>Developer resources</h1>
        <button className="primary print:hidden" onClick={() => window.print()}>
          Print or save PDF
        </button>
      </div>
      <div className="row print:hidden">
        {resources.map(([name], i) => (
          <a className="secondary" key={name} href={"#sheet-" + i}>
            {name}
          </a>
        ))}
      </div>
      {resources.map(([name, desc, code], i) => (
        <section
          id={"sheet-" + i}
          key={name}
          className="panel my-4 break-inside-avoid"
        >
          <h2>{name}</h2>
          <p>{desc}</p>
          <pre style={{ whiteSpace: "pre-wrap" }}>{code}</pre>
        </section>
      ))}
    </article>
  );
}
