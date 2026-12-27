import express from "express";
import { api } from "./api.mjs";
import { build } from "esbuild";
// Compile the trusted source in this local project once at startup.
await build({
  entryPoints: ["entry.jsx"],
  bundle: true,
  jsx: "automatic",
  outfile: "public/app.js",
});
import { project } from "./project.mjs";
const app = express();
const listeners = new Set();
if (project.kind === "chat")
  app.get("/api/events", async (req, res) => {
    const result = await api(
      new Request(new URL("/api/session", process.env.APP_URL), {
        headers: req.headers,
      }),
    );
    if (!result.ok || !(await result.json()).name) return res.sendStatus(401);
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    listeners.add(res);
    const heartbeat = setInterval(() => res.write(": alive\n\n"), 20000);
    res.on("close", () => {
      listeners.delete(res);
      clearInterval(heartbeat);
    });
  });
app.use(express.static("public"));
app.use(
  "/api",
  express.text({ type: "application/json", limit: "24kb" }),
  async (req, res) => {
    const request = new Request(new URL(req.originalUrl, process.env.APP_URL), {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" ? undefined : req.body,
    });
    const result = await api(request);
    if (
      project.kind === "chat" &&
      req.method === "POST" &&
      req.path === "/items" &&
      result.ok
    )
      for (const stream of listeners) stream.write("data: changed\n\n");
    result.headers.forEach((v, k) => res.setHeader(k, v));
    res.status(result.status).send(await result.text());
  },
);
app.listen(Number(process.env.PORT || 4100), "127.0.0.1", () =>
  console.log(process.env.APP_URL),
);
