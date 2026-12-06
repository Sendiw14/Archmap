// Contact sheet of every prototype: node docs/redesign/concepts/contact-sheet.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../..");
const { chromium } = createRequire(path.join(root, "apps/web/package.json"))("@playwright/test");
const ids = [
  ["a-survey", "A. Survey sheet"],
  ["b-ledger", "B. Ledger"],
  ["c-switchboard", "C. Switchboard"],
];
const shots = [
  ["hero-1440", 440],
  ["workspace-1440", 440],
  ["progress-1440", 440],
  ["workspace-390", 176],
];
const img = (id, n, w) =>
  `<img src="${pathToFileURL(path.join(import.meta.dirname, "out", id, n + ".png"))}" style="width:${w}px;border:1px solid #888;display:block">`;
const html = `<body style="margin:0;padding:24px;background:#e8e8e8;font:600 14px 'Helvetica Neue',Arial"><div style="display:grid;gap:22px">${ids
  .map(
    ([id, name]) =>
      `<div><div style="margin-bottom:8px">${name}</div><div style="display:flex;gap:14px;align-items:flex-start">${shots.map(([n, w]) => img(id, n, w)).join("")}</div></div>`,
  )
  .join("")}</div></body>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1860, height: 1000 } });
const tmp = path.join(import.meta.dirname, "out", "contact-sheet.html");
writeFileSync(tmp, html);
await p.goto(pathToFileURL(tmp).href);
await p.waitForTimeout(500);
await p.screenshot({ path: path.join(import.meta.dirname, "contact-sheet.png"), fullPage: true });
await b.close();
