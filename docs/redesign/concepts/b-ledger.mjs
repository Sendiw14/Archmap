// Concept B: Ledger. Thesis: a dependency is a citation, so the page is a ledger of source lines
// and the graph is marginalia that orients the reader.
import { circular, esc, load, packageGraph, REAL } from "./shared.mjs";

const INK = "#16130f";
const PAPER = "#fffdf8";
const RED = "#a8281d";
const GREY = "#6a6358";
const RULE = "#d9d3c7";
const SERIF = `'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif`;
const SANS = `'Helvetica Neue', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`;

const css = `
*{box-sizing:border-box;margin:0}
body{background:${PAPER};color:${INK};font-family:${SERIF};-webkit-font-smoothing:antialiased}
.mono{font-family:${MONO}}
.sc{font:600 11px/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${GREY}}
.code{font-family:${MONO};background:#f4efe4;padding:10px 12px;border-left:3px solid ${INK};white-space:pre-wrap;word-break:break-word}
.tag{font:600 10.5px/1 ${SANS};letter-spacing:.1em;text-transform:uppercase;border:1px solid ${INK};padding:3px 6px}
.btn{font:500 14px/1 ${SANS};padding:13px 18px;background:${INK};color:${PAPER};display:inline-block}
.btn.ghost{background:none;color:${INK};border:1px solid ${INK}}
`;
const doc = (t, w, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${w}"><title>${esc(t)}</title><style>${css}</style></head><body>${body}</body></html>`;

const head = (
  right = "",
) => `<header style="height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 40px;border-bottom:2px solid ${INK}">
  <div style="display:flex;align-items:baseline;gap:14px"><span style="font:700 15px ${SANS};letter-spacing:.22em">ARCHMAP</span><span class="sc">A ledger of imports</span></div>${right}</header>`;

function realRows(n) {
  const g = load("archmap");
  const label = (id) => id.replace(/^(file|external|builtin):/, "");
  return g.edges
    .filter(
      (e) =>
        e.source.startsWith("file:apps/cli") &&
        e.resolution === "resolved" &&
        !e.target.startsWith("builtin"),
    )
    .slice(0, n)
    .map((e) => ({ ...e, from: label(e.source), to: label(e.target) }));
}

const marginPackages = () => {
  const g = packageGraph();
  const names = [
    "@archmap/cli",
    "@archmap/analyzer",
    "@archmap/graph-core",
    "@archmap/graph-schema",
  ];
  const y = (i) => 16 + i * 62;
  const nodes = names
    .map(
      (n, i) =>
        `<g><rect x="6" y="${y(i)}" width="168" height="34" fill="${PAPER}" stroke="${INK}"/><text x="16" y="${y(i) + 21}" font-family="${MONO}" font-size="12" fill="${INK}">${esc(n.replace("@archmap/", ""))}</text></g>`,
    )
    .join("");
  const links = [
    [0, 1],
    [1, 2],
    [2, 3],
  ]
    .map(([a, b]) => {
      const e = g.edges.find((x) => x.source === names[a] && x.target === names[b]);
      return `<line x1="90" y1="${y(a) + 34}" x2="90" y2="${y(b) - 3}" stroke="${INK}" stroke-width="1.2" ${e && e.runtime === 0 ? 'stroke-dasharray="4 3"' : ""} marker-end="url(#m)"/>`;
    })
    .join("");
  return `<svg width="180" height="${y(3) + 50}"><defs><marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 1 L10 5 L0 9z" fill="${INK}"/></marker></defs>${links}${nodes}</svg>`;
};

async function hero() {
  const ev = realRows(1)[0];
  const rows = realRows(7)
    .map(
      (
        e,
        i,
      ) => `<div style="display:grid;grid-template-columns:36px 1fr 1fr 84px 96px;gap:16px;padding:13px 0;border-top:1px solid ${RULE};align-items:baseline">
      <span class="mono" style="font-size:12px;color:${GREY}">${i + 1}</span>
      <span class="mono" style="font-size:13px">${esc(e.from)}</span>
      <span class="mono" style="font-size:13px">${esc(e.to)}</span>
      <span style="font-size:13px;font-style:${e.dependencyClass === "type-only" ? "italic" : "normal"}">${e.dependencyClass}</span>
      <span class="mono" style="font-size:12px;color:${GREY}">${e.evidence.line}:${e.evidence.column}</span></div>`,
    )
    .join("");
  const body = `
  <div style="min-height:900px">
    ${head(`<nav style="display:flex;gap:26px;font:14px ${SANS}"><span>Demo</span><span>Import</span><span>Docs</span><span>Privacy</span><span>Security</span></nav>`)}
    <main style="display:grid;grid-template-columns:1fr 220px;gap:56px;padding:56px 40px 0 40px">
      <section>
        <div class="sc" style="color:${RED}">Static dependency analysis for JavaScript and TypeScript</div>
        <h1 style="font:400 76px/1.0 ${SERIF};letter-spacing:-.02em;margin:20px 0 28px;max-width:900px">The source line is the evidence.</h1>
        <div class="code" style="font-size:25px;line-height:1.35;border-left-width:4px;max-width:960px">${esc(ev.evidence.text)}</div>
        <div class="mono" style="margin-top:10px;font-size:13px;color:${GREY}"><span style="color:${RED}">1</span>&nbsp; ${esc(ev.evidence.file)}:${ev.evidence.line}:${ev.evidence.column} &nbsp;imports&nbsp; ${esc(ev.to)}</div>
        <p style="font-size:21px;line-height:1.5;margin-top:36px;max-width:660px">ARCHMAP reads JavaScript and TypeScript and records every import as an entry: who imports whom, how, and the exact line. The graph is drawn from the ledger. Nothing is inferred.</p>
        <div style="margin-top:28px;display:flex;gap:12px"><span class="btn">Open the demo</span><span class="btn ghost">Analyze a repository</span></div>
        <div style="margin-top:56px;max-width:960px">
          <div style="display:grid;grid-template-columns:36px 1fr 1fr 84px 96px;gap:16px;padding-bottom:8px;border-bottom:2px solid ${INK}"><span class="sc">No.</span><span class="sc">Importer</span><span class="sc">Imported</span><span class="sc">Kind</span><span class="sc">Line:col</span></div>
          ${rows}
          <div class="sc" style="margin-top:12px">Entries from this repository, analyzed at commit ${REAL.commit.slice(0, 7)}</div>
        </div>
      </section>
      <aside style="padding-top:8px"><div class="sc" style="margin-bottom:12px">Margin / packages</div>${marginPackages()}<p style="font-size:13px;line-height:1.45;color:${GREY};margin-top:10px">Importer above, imported below. Dashed: type-only.</p></aside>
    </main>
  </div>`;
  return doc("B hero", 1440, body);
}

function entry(e, i) {
  return `<article style="padding:22px 0;border-top:1px solid ${RULE};display:grid;grid-template-columns:44px 1fr;gap:16px">
    <div style="font:400 30px/1 ${SERIF};color:${RED}">${i + 1}</div>
    <div><div style="font-size:22px;line-height:1.3"><span class="mono" style="font-size:19px">${esc(e.source.replace("file:", ""))}</span> imports <span class="mono" style="font-size:19px">${esc(e.target.replace("file:", ""))}</span></div>
    <div class="code" style="margin-top:12px;font-size:16px">${esc(e.evidence.text)}</div>
    <div style="margin-top:10px;display:flex;gap:12px;align-items:center"><span class="mono" style="font-size:13px">${esc(e.evidence.file)}:${e.evidence.line}:${e.evidence.column}</span><span class="tag">${e.dependencyClass}</span><span class="tag">${e.importKind}</span><span style="font:13px ${SANS};color:${GREY}">Copy location</span></div></div></article>`;
}

function marginCycle(w = 240) {
  // a -> b -> c in a column, c -> a on the right.
  const ys = [14, 86, 158];
  const nm = ["a.ts", "b.ts", "c.ts"];
  const nodes = nm
    .map(
      (n, i) =>
        `<g><rect x="6" y="${ys[i]}" width="${w - 76}" height="40" fill="${PAPER}" stroke="${RED}" stroke-width="1.6"/><text x="18" y="${ys[i] + 25}" font-family="${MONO}" font-size="15" font-weight="700" fill="${INK}">${n}</text></g>`,
    )
    .join("");
  const mx = (w - 76) / 2 + 6;
  const links =
    [0, 1]
      .map(
        (i) =>
          `<line x1="${mx}" y1="${ys[i] + 40}" x2="${mx}" y2="${ys[i + 1] - 3}" stroke="${RED}" stroke-width="1.8" marker-end="url(#r)"/>`,
      )
      .join("") +
    `<polyline points="${w - 70},${ys[2] + 20} ${w - 28},${ys[2] + 20} ${w - 28},${ys[0] + 20} ${w - 68},${ys[0] + 20}" fill="none" stroke="${RED}" stroke-width="1.8" marker-end="url(#r)"/>`;
  return `<svg width="${w}" height="214"><defs><marker id="r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 1 L10 5 L0 9z" fill="${RED}"/></marker></defs>${links}${nodes}</svg>`;
}

async function workspaceDesktop() {
  const c = circular();
  const idx = c.nodes
    .map(
      (n) =>
        `<div style="padding:9px 0;border-top:1px solid ${RULE};display:flex;justify-content:space-between"><span class="mono" style="font-size:13px">${esc(n.displayName)}</span>${c.cycle.nodes.includes(n.id) ? `<span class="tag" style="border-color:${RED};color:${RED}">cycle</span>` : ""}</div>`,
    )
    .join("");
  const body = `
  <div style="height:900px;display:flex;flex-direction:column;overflow:hidden">
    ${head(`<nav style="display:flex;gap:24px;font:14px ${SANS}"><b style="border-bottom:2px solid ${INK};padding-bottom:3px">Ledger</b><span>Insights</span><span>Files</span><span>Report</span></nav><div style="display:flex;gap:10px;font:13px ${SANS}"><span class="tag">Demonstration data</span><span style="padding:3px 0">Share</span><span style="padding:3px 0">Export</span></div>`)}
    <div style="flex:1;display:grid;grid-template-columns:240px 1fr 300px;min-height:0">
      <aside style="padding:24px 24px 0 40px;border-right:1px solid ${INK}"><div class="sc" style="margin-bottom:10px">Modules (4)</div>${idx}<p style="font:12.5px/1.5 ${SANS};color:${GREY};margin-top:20px">circular, ${c.nodes.length} modules, ${c.edges.length} imports. Analyzer ${REAL.analyzer}, schema ${REAL.schema}.</p></aside>
      <section style="padding:28px 48px;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="sc" style="color:${RED}">Selected / runtime cycle C1</div><div style="font:13px ${SANS};color:${GREY}">Graph &nbsp; <b style="color:${INK}">Ledger</b> &nbsp; Fit &nbsp; Reset</div></div>
        <h1 style="font:400 38px/1.1 ${SERIF};margin:12px 0 10px;letter-spacing:-.01em">Three modules import each other in a loop.</h1>
        <p style="font-size:17px;line-height:1.5;color:#3a352c;max-width:640px;margin-bottom:18px">${esc(c.cycle.explanation)} Each entry below is the statement that closes one side of the loop.</p>
        ${c.cycleEdges.map(entry).join("")}
        <p style="font:12.5px/1.5 ${SANS};color:${GREY};border-top:1px solid ${RULE};padding-top:12px">Potential change impact is computed from static imports only. Dynamic loading outside literal imports is not seen.</p>
      </section>
      <aside style="padding:28px 40px 0 24px;border-left:1px solid ${INK}"><div class="sc" style="margin-bottom:12px">Margin / cycle C1</div>${marginCycle()}<p style="font:12.5px/1.5 ${SANS};color:${GREY};margin-top:10px">Entry 3 returns to a.ts, so the loop closes. Importer above, imported below.</p></aside>
    </div>
  </div>`;
  return doc("B workspace 1440", 1440, body);
}

async function workspaceMobile() {
  const c = circular();
  const body = `
  <div style="height:844px;overflow:hidden">
    <header style="height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:2px solid ${INK}"><span style="font:700 14px ${SANS};letter-spacing:.22em">ARCHMAP</span><span style="font:14px ${SANS}">Menu</span></header>
    <div style="padding:14px 16px 0"><div class="sc">circular / demonstration data</div>
      <div style="display:flex;gap:18px;font:14px ${SANS};margin:12px 0;border-bottom:1px solid ${RULE};padding-bottom:10px"><b style="border-bottom:2px solid ${INK};padding-bottom:6px">Ledger</b><span>Graph</span><span>Files</span><span>Insights</span></div>
      <div class="sc" style="color:${RED}">Runtime cycle C1</div>
      <h1 style="font:400 28px/1.12 ${SERIF};margin:8px 0 12px">Three modules import each other in a loop.</h1>
      <div style="display:flex;gap:16px;align-items:flex-start;margin-bottom:6px"><div style="flex:none">${marginCycle(150).replace('height="214"', 'height="214"')}</div><p style="font:13px/1.5 ${SANS};color:${GREY}">Loop: a.ts, b.ts, c.ts, back to a.ts. Each entry is the statement that closes one side.</p></div>
      ${c.cycleEdges
        .map(
          (e, i) =>
            `<article style="padding:14px 0;border-top:1px solid ${RULE};display:grid;grid-template-columns:28px 1fr;gap:10px"><div style="font:26px/1 ${SERIF};color:${RED}">${i + 1}</div><div><div style="font-size:17px;line-height:1.3"><span class="mono" style="font-size:15px">${esc(e.source.replace("file:", ""))}</span> imports <span class="mono" style="font-size:15px">${esc(e.target.replace("file:", ""))}</span></div><div class="code" style="margin-top:8px;font-size:14px">${esc(e.evidence.text)}</div><div class="mono" style="font-size:12px;margin-top:6px;color:${GREY}">${esc(e.evidence.file)}:${e.evidence.line}:${e.evidence.column} &nbsp; ${e.dependencyClass}</div></div></article>`,
        )
        .join("")}
    </div>
  </div>`;
  return doc("B workspace 390", 390, body);
}

async function progress() {
  const phases = [
    ["Queued", "Recorded"],
    ["Fetching", "Recorded"],
    ["Analyzing", "In progress"],
    ["Persisting", "Not started"],
  ];
  const rows = phases
    .map(
      (
        [p, s],
        i,
      ) => `<div style="display:grid;grid-template-columns:60px 1fr 160px;padding:18px 0;border-top:${i ? "1px solid " + RULE : "2px solid " + INK};align-items:baseline;${s === "Not started" ? "color:" + GREY : ""}">
      <span style="font:26px/1 ${SERIF};color:${s === "In progress" ? RED : "inherit"}">${i + 1}</span><span style="font-size:24px">${p}</span><span class="sc" style="text-align:right;${s === "In progress" ? "color:" + RED : ""}">${s}</span></div>`,
    )
    .join("");
  const body = `
  <div style="min-height:900px">
    ${head(`<span style="font:13px ${SANS}">mock-owner/mock-repo</span>`)}
    <main style="max-width:880px;margin:0 auto;padding:96px 40px">
      <div class="sc" style="color:${RED}">Analysis in progress</div>
      <h1 style="font:400 56px/1.04 ${SERIF};letter-spacing:-.015em;margin:16px 0 24px">The ledger is being written.</h1>
      <p style="font-size:20px;line-height:1.5;max-width:640px;margin-bottom:40px">ARCHMAP downloaded the repository and is reading each file. Entries appear when the analysis is saved. The result is kept for 24 hours.</p>
      ${rows}
      <div style="margin-top:32px;display:flex;gap:20px;align-items:center"><span class="btn ghost">Cancel analysis</span><span class="mono" style="font-size:14px;color:${GREY}">Elapsed 0:14</span></div>
    </main>
  </div>`;
  return doc("B progress", 1440, body);
}

export const concept = {
  id: "b-ledger",
  name: "B. Ledger",
  pages: async () => ({
    "hero-1440": [1440, 900, await hero()],
    "workspace-1440": [1440, 900, await workspaceDesktop()],
    "workspace-390": [390, 844, await workspaceMobile()],
    "progress-1440": [1440, 900, await progress()],
  }),
};
