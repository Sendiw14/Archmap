// Fails when a production build contains the component gallery. Run after `next build` (no ARCHMAP_GALLERY).
// node apps/web/scripts/check-no-gallery.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const next = path.resolve(import.meta.dirname, "../.next");
if (!existsSync(next)) {
  console.error("no .next build output: build first");
  process.exit(2);
}
const hits = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) {
      if (/gallery/i.test(f)) hits.push(p);
      if (f !== "cache" && f !== "node_modules") walk(p);
    } else if (/gallery/i.test(f)) hits.push(p);
  }
};
walk(path.join(next, "server"));
const manifest = path.join(next, "app-path-routes-manifest.json");
if (existsSync(manifest) && /gallery/i.test(readFileSync(manifest, "utf8")))
  hits.push(`${manifest} lists a gallery route`);
if (hits.length) {
  console.error(`gallery found in the production build:\n${hits.join("\n")}`);
  process.exit(1);
}
console.log("ok: no gallery route in the production build");
