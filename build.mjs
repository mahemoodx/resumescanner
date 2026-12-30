import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const worker = readFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "utf8",
);
const bundle = await build({
  entryPoints: ["src.jsx"],
  bundle: true,
  loader: { ".ttf": "binary" },
  minify: true,
  write: false,
  define: { PDF_WORKER: JSON.stringify(worker) },
  legalComments: "inline",
});
const font = readFileSync(
  "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
).toString("base64");
writeFileSync(
  "public/index.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="color-scheme" content="only light"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ResumeLens • ATS checker</title><style>@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font});font-weight:200 800}${readFileSync("style.css")}</style><div id="root"></div><script>${bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script></html>`,
);
