import React, { useEffect, useState } from "react";
export default function Workspace({ request, user }) {
  const [posts, set] = useState([]),
    [selected, edit] = useState(null),
    [error, report] = useState("");
  useEffect(() => {
    request("items")
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  async function submit(method, data, form) {
    try {
      await request("items", method, data);
      form?.reset();
      edit(null);
      set(await request("items"));
      report("");
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <>
      <form
        className="panel"
        key={selected?._id || "new"}
        onSubmit={(e) => {
          e.preventDefault();
          const fields = new FormData(e.target);
          submit(
            selected ? "PATCH" : "POST",
            {
              id: selected?._id,
              title: fields.get("title"),
              text: fields.get("text"),
              published: fields.has("publish"),
            },
            e.target,
          );
        }}
      >
        <label>
          Title
          <input name="title" defaultValue={selected?.title} required />
        </label>
        <label>
          Article
          <textarea name="text" defaultValue={selected?.text} required />
        </label>
        <label>
          <input
            type="checkbox"
            name="publish"
            defaultChecked={selected?.published}
          />
          Publish to all registered readers
        </label>
        <button>Save</button>
        {selected && (
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        )}
      </form>
      <p role="alert">{error}</p>
      {posts.map((post) => (
        <article key={post._id}>
          <small>
            {post.author} · {post.published ? "Published" : "Draft"}
          </small>
          <h2>{post.title}</h2>
          <p>{post.text}</p>
          {post.author === user && (
            <>
              <button
                onClick={() => {
                  edit(post);
                  window.scrollTo(0, 0);
                }}
              >
                Edit
              </button>
              <button
                onClick={() => {
                  if (confirm("Delete article?"))
                    submit("DELETE", { id: post._id });
                }}
              >
                Delete
              </button>
            </>
          )}
        </article>
      ))}
    </>
  );
}
