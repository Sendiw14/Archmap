// Build the concept prototypes: node docs/redesign/concepts/build.mjs [conceptId]
// Writes out/<id>/<screen>.html and out/<id>/<screen>.png from real analyzer output.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../../..");
const { chromium } = createRequire(path.join(root, "apps/web/package.json"))("@playwright/test");
const only = process.argv[2];
const ids = ["a-survey", "b-ledger", "c-switchboard"].filter((i) => !only || i === only);

const browser = await chromium.launch();
for (const id of ids) {
  let mod;
  try {
    mod = await import(`./${id}.mjs`);
  } catch (e) {
    if (e.code === "ERR_MODULE_NOT_FOUND") continue;
    throw e;
  }
  const out = path.join(import.meta.dirname, "out", id);
  mkdirSync(out, { recursive: true });
  const pages = await mod.concept.pages();
  for (const [name, [w, h, html]] of Object.entries(pages)) {
    writeFileSync(path.join(out, `${name}.html`), html);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: "load" });
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    await page.close();
    console.log(`${id}/${name}`);
  }
}
await browser.close();
