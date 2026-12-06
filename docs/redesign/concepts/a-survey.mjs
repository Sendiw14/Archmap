// Concept A: Survey sheet. Thesis: a dependency graph is a drawing, and a drawing has a title
// block, numbered references and leaders that point at the evidence.
import { circular, esc, layout, packageGraph, polyline, REAL } from "./shared.mjs";

const INK = "#1b2230";
const PAPER = "#fbfaf6";
const RULE = "#d8dce3";
const CYCLE = "#c2410c";
const SANS = `'Helvetica Neue', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`;

const css = `
*{box-sizing:border-box;margin:0}
body{background:${PAPER};color:${INK};font-family:${SANS};-webkit-font-smoothing:antialiased}
.grid{background-image:
 linear-gradient(${RULE} 1px,transparent 1px),linear-gradient(90deg,${RULE} 1px,transparent 1px),
 linear-gradient(#e9ebef 1px,transparent 1px),linear-gradient(90deg,#e9ebef 1px,transparent 1px);
 background-size:120px 120px,120px 120px,24px 24px,24px 24px;background-position:-1px -1px}
.mono{font-family:${MONO}}
.cap{font:600 11px/1 ${SANS};letter-spacing:.12em;text-transform:uppercase;color:#4a5568}
.btn{font:500 14px/1 ${SANS};border:1.5px solid ${INK};padding:12px 16px;background:${INK};color:#fff;text-decoration:none;display:inline-block}
.btn.ghost{background:transparent;color:${INK}}
.titleblock{border:1.5px solid ${INK};background:${PAPER};font-size:11px;display:grid;grid-template-columns:1fr 1fr}
.titleblock div{padding:6px 8px;border-top:1px solid ${INK}}
.titleblock div:nth-child(-n+2){border-top:0}
.titleblock div:nth-child(odd){border-right:1px solid ${INK}}
.titleblock b{display:block;font:600 9px/1 ${SANS};letter-spacing:.12em;color:#4a5568;margin-bottom:3px;text-transform:uppercase}
`;

const arrow = (id, color) =>
  `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill="${color}"/></marker>`;

const doc = (title, w, body, extra = "") =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${w}"><title>${esc(title)}</title><style>${css}${extra}</style></head><body>${body}</body></html>`;

// ---------- hero ----------
async function hero() {
  const g = packageGraph();
  const NW = 128;
  const NH = 50;
  const L = await layout(g.nodes, g.edges, { w: NW, h: NH, between: 30, within: 26 });
  const pad = 28;
  const W = L.width + pad * 2;
  const H = L.height + pad * 2 + 40;
  const tx = (p) => ({ x: p.x + pad, y: p.y + pad + 20 });

  const edgeSvg = g.edges
    .map((e) => {
      const pts = L.routes.get(e.id).map(tx);
      const dashed = e.runtime === 0;
      const mid = pts[Math.floor(pts.length / 2)];
      const label =
        e.count > 1
          ? `<g transform="translate(${mid.x - 12},${mid.y - 8})"><rect width="24" height="16" fill="${PAPER}"/><text x="12" y="12" text-anchor="middle" font-size="11" font-family="${MONO}" fill="${INK}">x${e.count}</text></g>`
          : "";
      return `<polyline points="${polyline(pts)}" fill="none" stroke="${INK}" stroke-width="1.25" ${dashed ? 'stroke-dasharray="5 4"' : ""} marker-end="url(#ah)"/>${label}`;
    })
    .join("");
  const nodeSvg = g.nodes
    .map((n) => {
      const p = tx(L.pos.get(n.id));
      const ext = n.kind === "external";
      return `<g transform="translate(${p.x},${p.y})"><rect width="${NW}" height="${NH}" fill="${ext ? "none" : "#fff"}" stroke="${INK}" stroke-width="${ext ? 1 : 1.5}" ${ext ? 'stroke-dasharray="2 3"' : ""}/>
      <text x="10" y="21" font-family="${MONO}" font-size="11.5" font-weight="600" fill="${INK}">${esc(n.id.replace("@archmap/", ""))}</text>
      <text x="10" y="38" font-family="${SANS}" font-size="10.5" fill="#4a5568" letter-spacing=".04em">${ext ? "EXTERNAL PACKAGE" : n.files + (n.files === 1 ? " FILE" : " FILES")}</text></g>`;
    })
    .join("");

  // Evidence balloon on the first analyzer > graph-core edge.
  const target = g.edges.find((e) => e.id === "@archmap/cli>@archmap/graph-core");
  const ev = target.evidence[0];
  const pts = L.routes.get(target.id).map(tx);
  const bp = pts[Math.floor(pts.length / 2)];
  const balloon = `<g><circle cx="${bp.x}" cy="${bp.y}" r="10" fill="${PAPER}" stroke="${CYCLE}" stroke-width="1.5"/><text x="${bp.x}" y="${bp.y + 4}" text-anchor="middle" font-size="11" font-weight="700" font-family="${SANS}" fill="${CYCLE}">1</text></g>`;

  const sheet = `
  <div style="position:relative;width:${W}px;height:${H + 150}px;border:1.5px solid ${INK};background:${PAPER}">
    <div style="position:absolute;inset:6px;border:.75px solid ${INK};pointer-events:none"></div>
    <div class="cap" style="position:absolute;left:18px;top:16px">Sheet 1 of 4 / Package level</div>
    <svg width="${W}" height="${H}" style="position:absolute;left:0;top:10px"><defs>${arrow("ah", INK)}</defs>${edgeSvg}${nodeSvg}${balloon}</svg>
    <div style="position:absolute;left:18px;bottom:18px;width:${W - 290}px;font-size:12.5px;line-height:1.5">
      <div class="cap" style="margin-bottom:8px;color:${CYCLE}">Reference 1</div>
      <div class="mono" style="font-size:12.5px;font-weight:600">${esc(ev.file)}:${ev.line}:${ev.column}</div>
      <div class="mono" style="margin-top:4px;padding:8px 10px;border-left:2px solid ${CYCLE};background:#fff">${esc(ev.text)}</div>
      <div style="margin-top:8px;color:#4a5568">cli imports graph-core. Direction: importer to imported.</div>
    </div>
    <div class="titleblock" style="position:absolute;right:18px;bottom:18px;width:240px">
      <div><b>Repository</b>ARCHMAP</div><div><b>Sheet</b>1 / 4</div>
      <div><b>Commit</b><span class="mono">${REAL.commit.slice(0, 7)}</span></div><div><b>Schema</b><span class="mono">${REAL.schema}</span></div>
      <div><b>Analyzer</b><span class="mono">${REAL.analyzer}</span></div><div><b>Edges</b>solid runtime, dashed type-only</div>
    </div>
  </div>`;

  const body = `
  <div class="grid" style="min-height:900px;position:relative">
    <header style="height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 48px;border-bottom:1.5px solid ${INK};background:${PAPER}">
      <div style="display:flex;align-items:center;gap:12px"><svg width="22" height="22" viewBox="0 0 22 22"><rect x="1" y="1" width="20" height="20" fill="none" stroke="${INK}" stroke-width="1.5"/><path d="M5 17 L11 5 L17 17 M7.5 12 H14.5" fill="none" stroke="${INK}" stroke-width="1.5"/></svg><span style="font:600 14px ${SANS};letter-spacing:.2em">ARCHMAP</span></div>
      <nav style="display:flex;gap:28px;font-size:14px"><span>Demo</span><span>Import</span><span>Docs</span><span>Privacy</span><span>Security</span></nav>
    </header>
    <main style="display:grid;grid-template-columns:460px 1fr;gap:40px;padding:112px 48px 0;align-items:start">
      <section>
        <div class="cap" style="margin-bottom:20px">Static dependency analysis for JavaScript and TypeScript</div>
        <h1 style="font:500 52px/1.04 ${SANS};letter-spacing:-.025em">Every import edge points to the line that created it.</h1>
        <p style="margin-top:24px;font-size:18px;line-height:1.55;color:#2d3748;max-width:460px">ARCHMAP reads your source and draws the dependency graph. Select any edge to see the file, the line and the statement behind it. Nothing is inferred.</p>
        <div style="margin-top:32px;display:flex;gap:12px"><a class="btn">Open the demo</a><a class="btn ghost">Analyze a repository</a></div>
        <p style="margin-top:20px;font-size:13px;color:#4a5568">The drawing on this page is ARCHMAP's own repository, analyzed at commit <span class="mono">${REAL.commit.slice(0, 7)}</span>.</p>
      </section>
      <section>${sheet}</section>
    </main>
  </div>`;
  return doc("A hero", 1440, body);
}

// ---------- workspace ----------
async function workspaceDesktop() {
  const c = circular();
  const NW = 150;
  const NH = 62;
  const GAP = 52;
  const order = ["file:d.ts", "file:a.ts", "file:b.ts", "file:c.ts"];
  const W = 840;
  const x0 = (W - (order.length * NW + (order.length - 1) * GAP)) / 2;
  const Y = 350;
  const pos = new Map(order.map((id, i) => [id, { x: x0 + i * (NW + GAP), y: Y }]));
  const inCycle = new Set(c.cycle.nodes);
  const cycleEdgeIds = new Set(c.cycle.evidence);
  const route = (e) => {
    const a = pos.get(e.source);
    const b = pos.get(e.target);
    if (a.x < b.x)
      return [
        { x: a.x + NW, y: a.y + NH / 2 },
        { x: b.x, y: b.y + NH / 2 },
      ];
    const top = Y - 70;
    return [
      { x: a.x + NW / 2, y: a.y },
      { x: a.x + NW / 2, y: top },
      { x: b.x + NW / 2, y: top },
      { x: b.x + NW / 2, y: b.y - 2 },
    ];
  };
  const L = { routes: new Map(c.edges.map((e) => [e.id, route(e)])), pos };
  const tx = (p) => p;
  const edgeSvg = c.edges
    .map((e) => {
      const on = cycleEdgeIds.has(e.id);
      const pts = L.routes.get(e.id).map(tx);
      return `<polyline points="${polyline(pts)}" fill="none" stroke="${on ? CYCLE : INK}" stroke-width="${on ? 2.25 : 1.25}" marker-end="url(#${on ? "ac" : "ah"})" opacity="${on ? 1 : 0.35}"/>`;
    })
    .join("");
  const refs = c.cycleEdges
    .map((e, i) => {
      const pts = L.routes.get(e.id).map(tx);
      const m =
        pts.length > 2
          ? { x: (pts[1].x + pts[2].x) / 2, y: pts[1].y + 14 }
          : { x: (pts[0].x + pts[1].x) / 2, y: pts[0].y };
      return `<g><circle cx="${m.x}" cy="${m.y - 14}" r="10" fill="${PAPER}" stroke="${CYCLE}" stroke-width="1.5"/><text x="${m.x}" y="${m.y - 10}" text-anchor="middle" font-size="11" font-weight="700" font-family="${SANS}" fill="${CYCLE}">${i + 1}</text></g>`;
    })
    .join("");
  const nodeSvg = c.nodes
    .map((n) => {
      const p = L.pos.get(n.id);
      const w = NW;
      const h = NH;
      const on = inCycle.has(n.id);
      return `<g transform="translate(${p.x},${p.y})" opacity="${on ? 1 : 0.45}">
      ${on ? `<rect x="-4" y="-4" width="${w + 8}" height="${h + 8}" fill="none" stroke="${CYCLE}" stroke-width="1"/>` : ""}
      <rect width="${w}" height="${h}" fill="#fff" stroke="${on ? CYCLE : INK}" stroke-width="${on ? 2 : 1.5}"/>
      <text x="12" y="${h / 2 - 2}" font-family="${MONO}" font-size="15" font-weight="700" fill="${INK}">${esc(n.displayName)}</text>
      <text x="12" y="${h / 2 + 16}" font-family="${SANS}" font-size="10.5" fill="#4a5568" letter-spacing=".05em">${on ? "RUNTIME CYCLE C1" : "NOT IN A CYCLE"}</text></g>`;
    })
    .join("");

  const rows = c.cycleEdges
    .map(
      (
        e,
        i,
      ) => `<div style="display:grid;grid-template-columns:24px 1fr;gap:10px;padding:12px 18px;border-top:1px solid ${RULE}"><b class="mono" style="color:${CYCLE};font-size:14px">${i + 1}</b>
      <div><div class="mono" style="font-weight:600;font-size:13px">${esc(e.evidence.file)}:${e.evidence.line}:${e.evidence.column}</div>
      <div class="mono" style="font-size:13px;margin-top:3px;color:#2d3748">${esc(e.evidence.text)}</div>
      <div style="font-size:12px;margin-top:3px;color:#4a5568">${esc(e.source.replace("file:", ""))} imports ${esc(e.target.replace("file:", ""))}, runtime</div></div></div>`,
    )
    .join("");

  const tree = c.nodes
    .map((n) => {
      const on = inCycle.has(n.id);
      return `<div style="display:flex;justify-content:space-between;padding:9px 12px;border-bottom:1px solid ${RULE};${on ? `background:#fff;border-left:3px solid ${CYCLE};padding-left:9px` : ""}"><span class="mono" style="font-size:13px">${esc(n.displayName)}</span>${on ? `<span class="cap" style="color:${CYCLE}">C1</span>` : ""}</div>`;
    })
    .join("");

  const body = `
  <div style="height:900px;display:grid;grid-template-rows:44px 36px 1fr;overflow:hidden">
    <header style="display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1.5px solid ${INK};background:${PAPER}">
      <div style="display:flex;align-items:center;gap:16px"><span style="font:600 13px ${SANS};letter-spacing:.2em">ARCHMAP</span><span style="color:#6b7280">/</span><span style="font-size:14px;font-weight:500">circular</span><span class="cap" style="border:1px solid ${INK};padding:4px 6px">Demonstration data</span></div>
      <nav style="display:flex;gap:4px;font-size:13px"><span style="padding:6px 12px;border:1.5px solid ${INK};background:${INK};color:#fff">1 Graph</span><span style="padding:6px 12px">2 Insights</span><span style="padding:6px 12px">3 Files</span><span style="padding:6px 12px">4 Report</span></nav>
      <div style="display:flex;gap:8px;font-size:13px"><span style="padding:6px 12px;border:1px solid ${INK}">Share</span><span style="padding:6px 12px;border:1px solid ${INK}">Export</span></div>
    </header>
    <div style="display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid ${INK};background:#fff;font-size:12.5px">
      <div style="display:flex;gap:18px"><b>Graph</b><span style="color:#4a5568">List</span><span style="color:#4a5568">Fit</span><span style="color:#4a5568">Reset</span></div>
      <span class="mono" style="color:#4a5568">4 modules, 4 imports, analyzer ${REAL.analyzer}, schema ${REAL.schema}</span>
    </div>
    <div style="display:grid;grid-template-columns:240px 1fr 360px;min-height:0">
      <aside style="border-right:1px solid ${INK};background:${PAPER}"><div class="cap" style="padding:14px 12px 10px">Index of modules</div>${tree}</aside>
      <div class="grid" style="position:relative;overflow:hidden">
        <svg width="${W}" height="720" style="position:absolute;left:0;top:0"><defs>${arrow("ah", INK)}${arrow("ac", CYCLE)}</defs>${edgeSvg}${nodeSvg}${refs}</svg>
        <div style="position:absolute;left:16px;top:14px" class="cap">Sheet 1 of 4 / Selected: runtime cycle C1</div>
        <div style="position:absolute;left:16px;bottom:16px;background:${PAPER};border:1px solid ${INK};padding:8px 12px;font-size:12px;display:flex;gap:18px"><span><svg width="28" height="8"><line x1="0" y1="4" x2="28" y2="4" stroke="${INK}" stroke-width="1.5"/></svg> runtime</span><span><svg width="28" height="8"><line x1="0" y1="4" x2="28" y2="4" stroke="${INK}" stroke-width="1.5" stroke-dasharray="5 4"/></svg> type-only</span><span style="color:${CYCLE}">&#9711; cycle member</span></div>
        <div class="titleblock" style="position:absolute;right:16px;bottom:16px;width:230px"><div><b>Repository</b>circular</div><div><b>Sheet</b>1 / 4</div><div><b>Status</b>completed</div><div><b>Commit</b>not recorded</div></div>
      </div>
      <aside style="border-left:1px solid ${INK};background:${PAPER};overflow:hidden">
        <div style="padding:16px 18px;border-bottom:1px solid ${INK}"><div class="cap" style="color:${CYCLE};margin-bottom:8px">Runtime cycle C1</div>
        <div style="font:500 22px/1.2 ${SANS}">3 modules import each other in a loop</div>
        <p style="font-size:13.5px;line-height:1.5;color:#2d3748;margin-top:8px">${esc(c.cycle.explanation)} Rule <span class="mono">${esc(c.cycle.rule)}</span>, severity ${esc(c.cycle.severity)}.</p></div>
        <div class="cap" style="padding:14px 18px 8px">Evidence schedule (${c.cycleEdges.length})</div>
        ${rows}
        <div style="padding:14px 18px;font-size:12px;color:#4a5568;border-top:1px solid ${RULE}">Potential change impact is computed from static imports only. Dynamic loading outside literal imports is not seen.</div>
      </aside>
    </div>
  </div>`;
  return doc("A workspace 1440", 1440, body);
}

async function workspaceMobile() {
  const c = circular();
  const ys = [28, 128, 228];
  const names = ["a.ts", "b.ts", "c.ts"];
  const nodes = names
    .map(
      (n, i) =>
        `<g transform="translate(40,${ys[i]})"><rect width="170" height="56" fill="#fff" stroke="${CYCLE}" stroke-width="2"/><rect x="-4" y="-4" width="178" height="64" fill="none" stroke="${CYCLE}" stroke-width="1"/><text x="14" y="26" font-family="${MONO}" font-size="16" font-weight="700" fill="${INK}">${n}</text><text x="14" y="44" font-size="10.5" font-family="${SANS}" fill="#4a5568" letter-spacing=".05em">RUNTIME CYCLE C1</text></g>`,
    )
    .join("");
  const links =
    [0, 1]
      .map(
        (i) =>
          `<line x1="125" y1="${ys[i] + 56}" x2="125" y2="${ys[i + 1] - 2}" stroke="${CYCLE}" stroke-width="2.25" marker-end="url(#ac)"/><circle cx="148" cy="${ys[i] + 78}" r="10" fill="${PAPER}" stroke="${CYCLE}" stroke-width="1.5"/><text x="148" y="${ys[i] + 82}" text-anchor="middle" font-size="11" font-weight="700" fill="${CYCLE}" font-family="${SANS}">${i + 1}</text>`,
      )
      .join("") +
    `<polyline points="210,${ys[2] + 28} 262,${ys[2] + 28} 262,${ys[0] + 28} 214,${ys[0] + 28}" fill="none" stroke="${CYCLE}" stroke-width="2.25" marker-end="url(#ac)"/><circle cx="262" cy="${ys[1] + 28}" r="10" fill="${PAPER}" stroke="${CYCLE}" stroke-width="1.5"/><text x="262" y="${ys[1] + 32}" text-anchor="middle" font-size="11" font-weight="700" fill="${CYCLE}" font-family="${SANS}">3</text>`;
  const rows = c.cycleEdges
    .map(
      (e, i) =>
        `<div style="display:grid;grid-template-columns:22px 1fr;gap:8px;padding:10px 0;border-top:1px solid ${RULE}"><b class="mono" style="color:${CYCLE}">${i + 1}</b><div><div class="mono" style="font-weight:600;font-size:13px">${esc(e.evidence.file)}:${e.evidence.line}:${e.evidence.column}</div><div class="mono" style="font-size:13px;margin-top:2px">${esc(e.evidence.text)}</div></div></div>`,
    )
    .join("");
  const body = `
  <div style="height:844px;position:relative;overflow:hidden" class="grid">
    <header style="height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;border-bottom:1.5px solid ${INK};background:${PAPER}"><span style="font:600 13px ${SANS};letter-spacing:.2em">ARCHMAP</span><span style="font-size:14px;font-weight:500">circular</span><span style="font-size:20px">&#9776;</span></header>
    <div style="display:flex;border-bottom:1px solid ${INK};background:#fff;font-size:14px"><span style="flex:1;text-align:center;padding:12px;background:${INK};color:#fff">Graph</span><span style="flex:1;text-align:center;padding:12px">List</span><span style="flex:1;text-align:center;padding:12px">Files</span></div>
    <div class="cap" style="padding:12px 14px">Neighborhood of cycle C1 / 3 of 4 modules</div>
    <svg width="390" height="320" style="display:block"><defs>${arrow("ac", CYCLE)}</defs>${links}${nodes}</svg>
    <section style="position:absolute;left:0;right:0;bottom:0;height:372px;background:${PAPER};border-top:1.5px solid ${INK};padding:10px 16px;box-shadow:0 -8px 0 rgba(27,34,48,.04)">
      <div style="width:40px;height:4px;background:${INK};margin:0 auto 12px"></div>
      <div class="cap" style="color:${CYCLE}">Runtime cycle C1</div>
      <div style="font:500 20px/1.2 ${SANS};margin:6px 0 8px">3 modules import each other in a loop</div>
      ${rows}
    </section>
  </div>`;
  return doc("A workspace 390", 390, body);
}

async function progress() {
  const phases = [
    ["Queued", "done"],
    ["Fetching", "done"],
    ["Analyzing", "active"],
    ["Persisting", "waiting"],
  ];
  const list = phases
    .map(
      (
        [p, s],
        i,
      ) => `<div style="display:grid;grid-template-columns:44px 1fr 120px;align-items:center;padding:16px 0;border-top:${i ? "1px solid " + RULE : "1.5px solid " + INK};${s === "waiting" ? "opacity:.5" : ""}">
      <span class="mono" style="font-size:13px">0${i + 1}</span>
      <span style="font:${s === "active" ? 600 : 500} 18px ${SANS}">${p}</span>
      <span class="cap" style="text-align:right;${s === "active" ? `color:${CYCLE}` : ""}">${s === "done" ? "Done" : s === "active" ? "In progress" : "Waiting"}</span></div>`,
    )
    .join("");
  const body = `
  <div class="grid" style="min-height:900px;position:relative">
    <header style="height:44px;display:flex;align-items:center;padding:0 16px;border-bottom:1.5px solid ${INK};background:${PAPER}"><span style="font:600 13px ${SANS};letter-spacing:.2em">ARCHMAP</span><span style="margin:0 16px;color:#6b7280">/</span><span style="font-size:14px;font-weight:500">mock-owner/mock-repo</span></header>
    <div style="position:absolute;left:120px;right:120px;top:120px;bottom:80px;border:1.5px solid ${INK};background:${PAPER}">
      <div style="position:absolute;inset:6px;border:.75px solid ${INK}"></div>
      <div style="padding:48px 56px;max-width:640px">
        <div class="cap">Sheet 1 of 4 / Not yet drawn</div>
        <h1 style="font:500 40px/1.1 ${SANS};letter-spacing:-.02em;margin:16px 0">Analyzing mock-owner/mock-repo</h1>
        <p style="font-size:16px;line-height:1.55;color:#2d3748;margin-bottom:32px">The repository archive has been downloaded. ARCHMAP is reading each file and resolving its imports. The drawing appears when the analysis is saved.</p>
        ${list}
        <div style="margin-top:32px;display:flex;gap:12px;align-items:center"><a class="btn ghost">Cancel analysis</a><span class="mono" style="font-size:13px;color:#4a5568">Elapsed 0:14</span></div>
      </div>
      <div class="titleblock" style="position:absolute;right:18px;bottom:18px;width:260px"><div><b>Repository</b>mock-repo</div><div><b>Status</b>analyzing</div><div><b>Ref</b>default branch</div><div><b>Kept for</b>24 hours</div></div>
    </div>
  </div>`;
  return doc("A progress", 1440, body);
}

export const concept = {
  id: "a-survey",
  name: "A. Survey sheet",
  pages: async () => ({
    "hero-1440": [1440, 900, await hero()],
    "workspace-1440": [1440, 900, await workspaceDesktop()],
    "workspace-390": [390, 844, await workspaceMobile()],
    "progress-1440": [1440, 900, await progress()],
  }),
};
