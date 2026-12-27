import "./workshops.mjs";
import { cpSync, mkdirSync, copyFileSync } from "node:fs";
import { buildSync } from "esbuild";
mkdirSync("public/vendor", { recursive: true });
cpSync("node_modules/monaco-editor/min/vs", "public/vendor/vs", {
  recursive: true,
});
buildSync({
  stdin: {
    contents:
      "import React from 'react';import {createRoot} from 'react-dom/client';Object.assign(window,{React,createRoot})",
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  outfile: "public/vendor/runtime.js",
});
copyFileSync(
  "node_modules/@babel/standalone/babel.min.js",
  "public/vendor/babel.js",
);
