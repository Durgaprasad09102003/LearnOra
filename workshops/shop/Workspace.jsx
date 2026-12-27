import React, { useEffect, useState, useRef } from "react";
import { project } from "./project.mjs";
const money = (n) => "₹" + (n / 100).toFixed(2);
export default function Workspace({ request }) {
  const [cart, set] = useState({}),
    [q, search] = useState(""),
    [orders, list] = useState([]),
    [error, report] = useState(""),
    [busy, lock] = useState(false);
  const reference = useRef(null);
  async function refresh() {
    list(await request("items"));
  }
  useEffect(() => {
    refresh().catch((e) => report(e.message));
  }, []);
  function adjust(sku, step) {
    reference.current = null;
    const next = { ...cart, [sku]: (cart[sku] || 0) + step };
    if (!next[sku]) delete next[sku];
    set(next);
  }
  const total = project.catalog.reduce(
    (sum, item) => sum + (cart[item.sku] || 0) * item.price,
    0,
  );
  async function submit(id) {
    lock(true);
    report("");
    try {
      if (id) await request("items", "PATCH", { id });
      else {
        reference.current ??= crypto.randomUUID();
        await request("items", "POST", { reference: reference.current, cart });
        set({});
        reference.current = null;
      }
      await refresh();
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <p>Training store · Practice orders only. No payments or deliveries.</p>
      <label>
        Find products
        <input value={q} onChange={(e) => search(e.target.value)} />
      </label>
      <div className="grid">
        {project.catalog
          .filter((item) => item.name.toLowerCase().includes(q.toLowerCase()))
          .map((p) => (
            <article key={p.sku}>
              <h2>{p.name}</h2>
              <p>{money(p.price)}</p>
              <button
                disabled={busy || !cart[p.sku]}
                onClick={() => adjust(p.sku, -1)}
              >
                Remove
              </button>
              {cart[p.sku] || 0}{" "}
              <button
                disabled={busy || cart[p.sku] >= 10}
                onClick={() => adjust(p.sku, 1)}
              >
                Add
              </button>
            </article>
          ))}
      </div>
      <section className="panel">
        <h2>Basket</h2>
        {project.catalog
          .filter((p) => cart[p.sku])
          .map((p) => (
            <p key={p.sku}>
              {p.name} × {cart[p.sku]} · {money(p.price * cart[p.sku])}
            </p>
          ))}
        <button disabled={busy || !total} onClick={() => submit()}>
          Place order · {money(total)}
        </button>
      </section>
      {error && <p role="alert">{error}</p>}
      <h2>My orders</h2>
      {orders.map((o) => (
        <article key={o._id}>
          <strong>
            {o.status} · {money(o.total)}
          </strong>
          <p>{o.lines.map((l) => l.name + " × " + l.units).join(", ")}</p>
          {o.status === "Placed" && (
            <button disabled={busy} onClick={() => submit(o._id)}>
              Cancel order
            </button>
          )}
        </article>
      ))}
    </>
  );
}
