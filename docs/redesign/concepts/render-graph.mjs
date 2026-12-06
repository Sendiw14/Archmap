// Renders the Ledger Graph-view prototype for condition 1 of ADR-0006 and checks label sizes in a real browser.
// Needs out/graph-scale.bundle.mjs (see graph-scale.mjs). node docs/redesign/concepts/render-graph.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { load, esc } from "./shared.mjs";
import { synthetic, toElkGraph, toLayoutData } from "./out/graph-scale.bundle.mjs";

const root = path.resolve(import.meta.dirname, "../../..");
const req = createRequire(path.join(root, "apps/web/package.json"));
const elk = new (req("elkjs/lib/elk.bundled.js"))();
const { chromium } = req("@playwright/test");

const VIEW = { w: 1120, h: 788 }; // canvas beside a 320 px ledger rail at 1440x900
const PAPER = "#fffdf8",
  INK = "#1c1a17",
  GREY = "#6a6358",
  RED = "#a8281d",
  RULE = "#d9d3c7";
const mid = (t) => (t.length > 19 ? `${t.slice(0, 9)}\u2026${t.slice(-9)}` : t);
const MIN_PX = 11;
const FLOOR = MIN_PX / 12; // smallest base label is 12 px, so zoom never goes below this

async function lay(vg, size) {
  const laid = await elk.layout(toElkGraph(vg, "RIGHT", size));
  return { ...toLayoutData(laid, size), algorithm: laid.layoutOptions["elk.algorithm"] };
}

function svg({ nodes, drawn, positions, routes, size, scale, origin, label, selected, typeOnly }) {
  const fs = 13,
    fs2 = 12;
  const edges = drawn.map((e) => {
    const pts = routes.get(e.id);
    if (!pts) return "";
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const sel = selected?.has(e.source) && selected?.has(e.target);
    const dashed = typeOnly(e) ? ' stroke-dasharray="5 4"' : "";
    return `<path d="${d}" fill="none" stroke="${sel ? RED : GREY}" stroke-width="${sel ? 1.8 : 1.1}"${dashed} marker-end="url(#a${sel ? "r" : "g"})"/>`;
  });
  const boxes = nodes.map((n) => {
    const p = positions.get(n.id);
    if (!p) return "";
    const sel = selected?.has(n.id);
    const [t, sub] = label(n);
    return (
      `<g data-label="1"><rect x="${p.x}" y="${p.y}" width="${size.width}" height="${size.height}" fill="${PAPER}" stroke="${sel ? RED : INK}" stroke-width="${sel ? 2 : 1}"/>` +
      `<text x="${p.x + 8}" y="${p.y + 19}" font-family="SF Mono,Menlo,monospace" font-size="${fs}" fill="${INK}">${esc(t)}</text>` +
      `<text x="${p.x + 8}" y="${p.y + 36}" font-family="Helvetica Neue,Arial,sans-serif" font-size="${fs2}" fill="${GREY}">${esc(sub)}</text></g>`
    );
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.w}" height="${VIEW.h}" style="background:${PAPER}">
<defs><marker id="ag" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${GREY}"/></marker>
<marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${RED}"/></marker></defs>
<g transform="translate(${origin.x} ${origin.y}) scale(${scale})">${edges.join("")}${boxes.join("")}</g></svg>`;
}

const page = (
  title,
  note,
  body,
) => `<!doctype html><meta charset=utf-8><body style="margin:0;background:${PAPER};font-family:Helvetica Neue,Arial,sans-serif;color:${INK};width:1440px;height:900px;display:grid;grid-template-columns:320px 1fr;grid-template-rows:112px 1fr">
<header style="grid-column:1/3;border-bottom:1px solid ${RULE};padding:20px 28px"><div style="font:600 11px/1 SF Mono,Menlo,monospace;letter-spacing:.08em;color:${GREY}">GRAPH VIEW · PROTOTYPE</div><div style="font:500 24px/1.2 Iowan Old Style,Georgia,serif;margin-top:8px">${esc(title)}</div></header>
<aside style="border-right:1px solid ${RULE};padding:20px 24px;font-size:13px;line-height:1.5;color:${GREY}">${note}</aside><main>${body}</main>`;

const out = [];

// 1. ARCHMAP, all 26 nodes. Compact cards; default zoom = fit if that keeps labels at the minimum, else the minimum.
{
  const g = load("archmap");
  const map = new Map();
  for (const e of g.edges) {
    if (!e.target) continue;
    const k = `${e.source}>>${e.target}`;
    const cur = map.get(k) ?? { id: k, source: e.source, target: e.target, cls: new Set() };
    cur.cls.add(e.dependencyClass);
    map.set(k, cur);
  }
  const vg = { nodes: g.nodes, drawn: [...map.values()] };
  const size = { width: 164, height: 42, layerSpacing: 48 };
  const L = await lay(vg, size);
  let W = 0,
    H = 0;
  for (const p of L.positions.values()) {
    W = Math.max(W, p.x + size.width);
    H = Math.max(H, p.y + size.height);
  }
  const fit = Math.min(1, VIEW.w / W, VIEW.h / H);
  const scale = Math.max(fit, FLOOR);
  const s = svg({
    nodes: g.nodes,
    drawn: vg.drawn,
    ...L,
    size,
    scale,
    origin: { x: 0, y: 0 },
    label: (n) => [mid(n.displayName), n.kind === "file" ? (n.package ?? "") : n.kind],
    typeOnly: (e) => e.cls.size === 1 && e.cls.has("type-only"),
  });
  out.push({
    file: "graph-view-archmap",
    layout: `${Math.round(W)}x${Math.round(H)}`,
    fit: +fit.toFixed(3),
    scale: +scale.toFixed(3),
    algorithm: L.algorithm,
    nodes: g.nodes.length,
    html: page(
      "ARCHMAP, all 26 nodes at default zoom",
      `Whole graph, layered left to right, importer to imported. Real analyzer output (commit 509555b).<br><br>Solid line: runtime. Dashed line: type-only. Cards are ${size.width} by ${size.height}. Fit-all scale ${fit.toFixed(2)}; the default is the larger of fit and the 11 px label minimum (${FLOOR.toFixed(2)}).`,
      s,
    ),
  });
}

// 2. 1,000 files, directory groups (the app's initial frontier), minimum legible zoom framed on the busiest group.
{
  const sy = synthetic(1000);
  const size = { width: 164, height: 42, layerSpacing: 48 };
  const vg = sy.grouped;
  const L = await lay(vg, size);
  const scale = FLOOR;
  const deg = new Map();
  for (const e of vg.drawn) {
    deg.set(e.source, (deg.get(e.source) ?? 0) + 1);
    deg.set(e.target, (deg.get(e.target) ?? 0) + 1);
  }
  const hub = [...deg.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  const hp = L.positions.get(hub);
  const origin = {
    x: VIEW.w / 2 - (hp.x + size.width / 2) * scale,
    y: VIEW.h / 2 - (hp.y + size.height / 2) * scale,
  };
  const keep = new Set([hub]);
  for (const e of vg.drawn) {
    if (e.source === hub) keep.add(e.target);
    if (e.target === hub) keep.add(e.source);
  }
  const inView = vg.nodes.filter((n) => {
    const p = L.positions.get(n.id);
    const x = origin.x + p.x * scale,
      y = origin.y + p.y * scale;
    return (
      x >= 0 && y >= 0 && x + size.width * scale <= VIEW.w && y + size.height * scale <= VIEW.h
    );
  }).length;
  const s = svg({
    nodes: vg.nodes,
    drawn: vg.drawn,
    ...L,
    size,
    scale,
    origin,
    selected: keep,
    label: (n) => [
      mid(n.displayName),
      n.kind === "group" ? `${n.memberCount} modules` : (n.package ?? n.kind),
    ],
    typeOnly: (e) => e.dependencyClass === "type-only",
  });
  out.push({
    file: "graph-view-1000",
    nodes: vg.nodes.length,
    edges: vg.drawn.length,
    inView,
    scale: +scale.toFixed(3),
    algorithm: L.algorithm,
    html: page(
      "Synthetic benchmark graph, 1,000 files, grouped by directory",
      `Synthetic benchmark graph, not analyzer output (generator seed 42, 1,000 files). ${vg.nodes.length} groups and modules drawn, ${vg.drawn.length} aggregated edges; ${inView} are inside this frame at the minimum legible zoom (${scale.toFixed(2)}), the rest are reachable by pan, search and the ledger.<br><br>Framed on the most connected group. Its direct neighbours are outlined in red.`,
      s,
    ),
  });
  // Same layout and zoom; edges only for the selected group (focus and context). Everything else stays as a labelled node.
  const focusEdges = vg.drawn.filter((e) => e.source === hub || e.target === hub);
  const s2 = svg({
    nodes: vg.nodes,
    drawn: focusEdges,
    ...L,
    size,
    scale,
    origin,
    selected: keep,
    label: (n) => [
      mid(n.displayName),
      n.kind === "group" ? `${n.memberCount} modules` : (n.package ?? n.kind),
    ],
    typeOnly: (e) => e.dependencyClass === "type-only",
  });
  out.push({
    file: "graph-view-1000-focus",
    nodes: vg.nodes.length,
    edges: focusEdges.length,
    inView,
    scale: +scale.toFixed(3),
    algorithm: L.algorithm,
    html: page(
      "Same graph, edges on demand for the selected group",
      `Same 1,000-file synthetic benchmark graph, same layout and zoom. Only the ${focusEdges.length} edges that touch the selected group are drawn; the other ${vg.drawn.length - focusEdges.length} stay in the ledger and appear when their endpoint is selected. Synthetic benchmark graph, not analyzer output.`,
      s2,
    ),
  });
}

const browser = await chromium.launch();
const report = [];
for (const o of out) {
  const f = path.join(import.meta.dirname, "out", `${o.file}.html`);
  writeFileSync(f, o.html);
  const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.goto(`file://${f}`);
  await pg.screenshot({ path: path.join(import.meta.dirname, "out", `${o.file}.png`) });
  // smallest rendered text size actually on screen
  const px = await pg.evaluate(() => {
    const sizes = [...document.querySelectorAll("svg g[data-label] text")].map((t) => {
      const r = t.getBoundingClientRect();
      return {
        fs: parseFloat(getComputedStyle(t).fontSize) * (r.height / t.getBBox().height),
        h: r.height,
      };
    });
    const first = sizes.filter((s) => s.fs > 0);
    return {
      primaryMin: Math.min(...first.filter((_, i) => i % 2 === 0).map((s) => s.fs)),
      secondaryMin: Math.min(...first.filter((_, i) => i % 2 === 1).map((s) => s.fs)),
    };
  });
  report.push({
    ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== "html")),
    renderedPx: px,
  });
  await pg.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
writeFileSync(
  path.join(import.meta.dirname, "out/graph-view.json"),
  JSON.stringify(report, null, 2) + "\n",
);
