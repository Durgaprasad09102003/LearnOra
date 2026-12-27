import { strToU8, zipSync } from "fflate";
// Build a runnable folder without modifying the learner's editor buffers.
export function projectZip(
  files: Record<string, string>,
  course: number,
  campus = false,
) {
  const source = { ...files };
  const header =
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./style.css">';
  if (course === 3) {
    source["index.html"] =
      "<!doctype html><html><head>" +
      header +
      '</head><body><div id="root"></div>' +
      files["index.html"] +
      '<script src="./helpers.js"></script><script type="module" src="/main.jsx"></script></body></html>';
    source["main.jsx"] =
      'import React from "react"\nimport {createRoot} from "react-dom/client"\nimport App from "./App.jsx"\ncreateRoot(document.getElementById("root")).render(<App/>)\n';
    source["App.jsx"] =
      'import React from "react"\n' +
      files["App.jsx"] +
      "\nexport default App\n";
    source["package.json"] = JSON.stringify(
      {
        name: "learnora-practice",
        private: true,
        type: "module",
        scripts: { dev: "vite", build: "vite build", preview: "vite preview" },
        dependencies: { react: "^19.3.1", "react-dom": "^19.3.1" },
        devDependencies: { vite: "^7.0.0" },
      },
      null,
      2,
    );
    source["README.md"] =
      "Use Node 22.20 or compatible. Run npm install and npm run dev. Run npm run build to prepare dist for a static host. This export assumes an App component without imports or exports as used in the playground.";
  } else {
    const markup = files["index.html"];
    const openDoc = /<head(?:\s[^>]*)?>/i;
    const doc = openDoc.test(markup)
      ? markup.replace(openDoc, (m) => m + header)
      : "<!doctype html><html><head>" +
        header +
        "</head><body>" +
        markup +
        "</body></html>";
    const scripts =
      '<script src="./' +
      (course === 2 ? "index.js" : "helpers.js") +
      '"></script>';
    source["index.html"] = /<\/body>/i.test(doc)
      ? doc.replace(/<\/body>/i, scripts + "</body>")
      : doc + scripts;
    source["README.md"] =
      "Open index.html in a browser. Keep the other files beside it. Use the browser developer console to read printed output.";
  }
  if (campus) {
    const text = files["index.html"];
    const navigation = text.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/i)?.[0] || "";
    const paths = {
      home: "index.html",
      lesson: "lesson.html",
      review: "review.html",
    };
    const pages = Object.entries(paths).map(([id, name]) => {
      const section = text.match(
        new RegExp('<section id="' + id + '">([\\s\\S]*?)</section>', "i"),
      );
      if (!section) return null;
      const content = (navigation + "<main>" + section[1] + "</main>").replace(
        /href="#(home|lesson|review)"/g,
        (_, target: keyof typeof paths) => 'href="' + paths[target] + '"',
      );
      return {
        name,
        doc:
          '<!doctype html><html lang="en"><head>' +
          header +
          "<title>Campus · " +
          id +
          "</title></head><body>" +
          content +
          '<script src="./helpers.js"></script></body></html>',
      };
    });
    if (pages.every((page) => page !== null)) {
      source["original-source.txt"] = text;
      for (const page of pages) source[page.name] = page.doc;
    }
  }
  return zipSync(
    Object.fromEntries(
      Object.entries(source).map(([name, text]) => [name, strToU8(text)]),
    ),
  );
}
