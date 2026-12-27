import React, { useEffect, useState } from "react";
export default function Workspace({ request }) {
  const [items, set] = useState([]),
    [error, report] = useState("");
  useEffect(() => {
    request("items")
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = form.elements.documentFile.files[0];
    try {
      if (!file || file.size > 8000)
        throw Error("Choose a text file under 8001 bytes");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      await request("items", "POST", { name: file.name, text });
      set(await request("items"));
      form.reset();
      report("");
    } catch (e) {
      report(e.message);
    }
  }
  async function remove(id) {
    try {
      await request("items", "DELETE", { id });
      set(await request("items"));
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <form onSubmit={submit}>
        <label>
          Plain text · 8 KB maximum · letters, digits, underscores or hyphens in
          filenames
          <input required type="file" accept=".txt" name="documentFile" />
        </label>
        <button>Upload</button>
      </form>
      <p role="alert">{error}</p>
      {items.map((item) => (
        <article key={item._id}>
          <details>
            <summary>{item.name}</summary>
            <p>{item.text}</p>
          </details>
          <a
            download={item.name}
            href={
              "data:text/plain;charset=utf-8," + encodeURIComponent(item.text)
            }
          >
            Download
          </a>
          <button onClick={() => remove(item._id)}>Delete</button>
        </article>
      ))}
    </>
  );
}
