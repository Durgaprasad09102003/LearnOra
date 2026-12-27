export function preview(
  i: number,
  source: string,
  css: string,
  markup: string,
  helpers: string,
  origin = location.origin,
) {
  const text = JSON.stringify(source).replaceAll("<", "\\u003c");
  const head = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval' ${origin}/vendor/; img-src data:; form-action 'none'; base-uri 'none'"><style>body{font:16px system-ui;padding:10px}button{padding:10px 16px;margin:5px;background:#5246ed;color:white;border:0;border-radius:6px}pre{white-space:pre-wrap}</style><div id="root"></div><script>
function printLine(...args){let t=document.createElement('pre');t.textContent=args.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ');document.body.append(t)}
console.log=console.error=printLine;onerror=m=>printLine(m);onunhandledrejection=e=>printLine(e.reason)
</script>`;
  const extras =
    "<style>" +
    css +
    "</style>" +
    (i === 0 ? source : markup) +
    "<script>(0,eval)(" +
    JSON.stringify(helpers).replaceAll("<", "\\u003c") +
    ")</script>";
  if (i === 0) return head + extras;
  if (i === 1) return head + extras + "<style>" + source + "</style>";
  if (i === 2) return head + extras + "<script>(0,eval)(" + text + ")</script>";
  return (
    head +
    extras +
    `<script src="/vendor/runtime.js"></script><script src="/vendor/babel.js"></script><script>const code=Babel.transform(${text},{presets:[['react',{runtime:'classic'}]]}).code;(0,eval)(code+'\\ncreateRoot(document.getElementById("root")).render(React.createElement(App))')</script>`
  );
}
