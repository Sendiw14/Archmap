// Concept C: Switchboard (own concept, not derived from the three seeds). Thesis: the same imports
// read two ways at once. A dependency matrix (row imports column) gives exact positions that never
// move and stay legible at any size; the node-link view gives shape. Every filled cell is one
// proven import and opens its line.
import { circular, esc, load, REAL } from "./shared.mjs";

const INK = "#0f1720";
const BG = "#f4f5f7";
const PANEL = "#ffffff";
const LINE = "#cdd3dc";
const AMBER = "#b45309";
const AMBER_SOFT = "#fdecd2";
const SEL = "#2547d0";
const SEL_SOFT = "#e6ecff";
const MUTED = "#566173";
const SANS = `'Helvetica Neue', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`;

const css = `
*{box-sizing:border-box;margin:0}
body{background:${BG};color:${INK};font-family:${SANS};-webkit-font-smoothing:antialiased}
.mono{font-family:${MONO}}
.lab{font:600 11px/1 ${SANS};letter-spacing:.1em;text-transform:uppercase;color:${MUTED}}
.card{background:${PANEL};border:1px solid ${INK}}
.btn{font:500 14px/1 ${SANS};padding:13px 18px;background:${INK};color:#fff;display:inline-block;border-radius:2px}
.btn.ghost{background:none;color:${INK};border:1px solid ${INK}}
.pill{font:600 10.5px/1 ${SANS};letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border:1px solid ${INK}}
`;
const doc = (t, w, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${w}"><title>${esc(t)}</title><style>${css}</style></head><body>${body}</body></html>`;

/**
 * Matrix SVG. order: node ids. cells: Map("row|col" -> { cls, hot }). Row imports column.
 */
function matrix({
  ids,
  label,
  cells,
  cell,
  labelW,
  labelH,
  sel,
  cycleSet,
  fontSize = 11,
  showLabelsTop = true,
}) {
  const n = ids.length;
  const W = labelW + n * cell + 2;
  const H = labelH + n * cell + 2;
  const parts = [];
  const selIdx = sel ? { r: ids.indexOf(sel.r), c: ids.indexOf(sel.c) } : null;
  if (selIdx) {
    parts.push(
      `<rect x="${labelW}" y="${labelH + selIdx.r * cell}" width="${n * cell}" height="${cell}" fill="${SEL_SOFT}"/>`,
    );
    parts.push(
      `<rect x="${labelW + selIdx.c * cell}" y="${labelH}" width="${cell}" height="${n * cell}" fill="${SEL_SOFT}"/>`,
    );
  }
  for (let i = 0; i < n; i++) {
    parts.push(
      `<rect x="${labelW + i * cell}" y="${labelH + i * cell}" width="${cell}" height="${cell}" fill="${LINE}" opacity=".45"/>`,
    );
  }
  for (let i = 0; i <= n; i++) {
    parts.push(
      `<line x1="${labelW}" y1="${labelH + i * cell}" x2="${labelW + n * cell}" y2="${labelH + i * cell}" stroke="${LINE}"/>`,
    );
    parts.push(
      `<line x1="${labelW + i * cell}" y1="${labelH}" x2="${labelW + i * cell}" y2="${labelH + n * cell}" stroke="${LINE}"/>`,
    );
  }
  ids.forEach((id, i) => {
    const hotRow = selIdx && selIdx.r === i;
    const hotCol = selIdx && selIdx.c === i;
    parts.push(
      `<text x="${labelW - 8}" y="${labelH + i * cell + cell / 2 + 4}" text-anchor="end" font-family="${MONO}" font-size="${fontSize}" fill="${hotRow ? SEL : INK}" font-weight="${hotRow ? 700 : 400}">${esc(label(id))}</text>`,
    );
    if (showLabelsTop)
      parts.push(
        `<text transform="translate(${labelW + i * cell + cell / 2 + 4},${labelH - 8}) rotate(-90)" font-family="${MONO}" font-size="${fontSize}" fill="${hotCol ? SEL : INK}" font-weight="${hotCol ? 700 : 400}">${esc(label(id))}</text>`,
      );
  });
  const m = cell * 0.62;
  for (const [key, v] of cells) {
    const [r, c] = key.split("|").map((x) => ids.indexOf(x));
    if (r < 0 || c < 0) continue;
    const x = labelW + c * cell + (cell - m) / 2;
    const y = labelH + r * cell + (cell - m) / 2;
    const col = cycleSet && cycleSet.has(key) ? AMBER : INK;
    if (cycleSet && cycleSet.has(key))
      parts.push(
        `<rect x="${labelW + c * cell + 1}" y="${labelH + r * cell + 1}" width="${cell - 1}" height="${cell - 1}" fill="${AMBER_SOFT}"/>`,
      );
    parts.push(
      v.typeOnly
        ? `<rect x="${x}" y="${y}" width="${m}" height="${m}" fill="none" stroke="${col}" stroke-width="2"/>`
        : `<rect x="${x}" y="${y}" width="${m}" height="${m}" fill="${col}"/>`,
    );
  }
  if (selIdx && selIdx.r >= 0 && selIdx.c >= 0)
    parts.push(
      `<rect x="${labelW + selIdx.c * cell + 1}" y="${labelH + selIdx.r * cell + 1}" width="${cell - 1}" height="${cell - 1}" fill="none" stroke="${SEL}" stroke-width="3"/>`,
    );
  return {
    svg: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join("")}</svg>`,
    W,
    H,
  };
}

const fileMatrixData = () => {
  const g = load("archmap");
  const files = g.nodes
    .filter((n) => n.kind === "file")
    .map((n) => n.id)
    .sort();
  const cells = new Map();
  for (const e of g.edges) {
    if (!files.includes(e.source) || !files.includes(e.target)) continue;
    const k = `${e.source}|${e.target}`;
    const cur = cells.get(k) ?? { typeOnly: true, evidence: e.evidence };
    if (e.dependencyClass !== "type-only") cur.typeOnly = false;
    cells.set(k, cur);
  }
  return { files, cells, g };
};

async function hero() {
  const { files, cells } = fileMatrixData();
  const short = (id) =>
    id
      .replace("file:", "")
      .replace(/^packages\//, "")
      .replace(/^apps\//, "")
      .replace("/src", "");
  const sel = { r: "file:apps/cli/src/report.ts", c: "file:packages/graph-core/src/index.ts" };
  const m = matrix({ ids: files, label: short, cells, cell: 27, labelW: 226, labelH: 176, sel });
  const ev = cells.get(`${sel.r}|${sel.c}`).evidence;
  const nImports = [...cells.values()].length;
  const body = `
  <div style="min-height:900px">
    <header style="height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 40px;border-bottom:1px solid ${INK};background:${PANEL}">
      <div style="display:flex;align-items:center;gap:12px"><svg width="22" height="22" viewBox="0 0 22 22"><rect x="1" y="1" width="9" height="9" fill="${INK}"/><rect x="12" y="12" width="9" height="9" fill="${INK}"/><rect x="12" y="1" width="9" height="9" fill="none" stroke="${INK}" stroke-width="1.6"/><rect x="1" y="12" width="9" height="9" fill="none" stroke="${INK}" stroke-width="1.6"/></svg><span style="font:700 14px ${SANS};letter-spacing:.2em">ARCHMAP</span></div>
      <nav style="display:flex;gap:28px;font-size:14px"><span>Demo</span><span>Import</span><span>Docs</span><span>Privacy</span><span>Security</span></nav>
    </header>
    <main style="display:grid;grid-template-columns:470px 1fr;gap:48px;padding:64px 40px 0;align-items:start">
      <section>
        <div class="lab">Static dependency analysis for JavaScript and TypeScript</div>
        <h1 style="font:600 50px/1.06 ${SANS};letter-spacing:-.025em;margin:18px 0 22px">Read the imports as a matrix. Follow any cell to its line.</h1>
        <p style="font-size:18px;line-height:1.55;color:#2c3645">Each filled cell is one import that ARCHMAP found: the row imports the column. Select it to see the file, the line and the statement. The same imports are available as a graph.</p>
        <div style="margin-top:30px;display:flex;gap:12px"><span class="btn">Open the demo</span><span class="btn ghost">Analyze a repository</span></div>
        <div style="margin-top:34px;display:flex;gap:22px;font-size:13px;color:${MUTED};align-items:center">
          <span style="display:flex;align-items:center;gap:8px"><svg width="14" height="14"><rect width="14" height="14" fill="${INK}"/></svg>runtime</span>
          <span style="display:flex;align-items:center;gap:8px"><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" fill="none" stroke="${INK}" stroke-width="2"/></svg>type-only</span>
          <span style="display:flex;align-items:center;gap:8px"><svg width="14" height="14"><rect width="14" height="14" fill="${AMBER_SOFT}"/><rect x="2" y="2" width="10" height="10" fill="${AMBER}"/></svg>in a cycle</span>
        </div>
        <div class="card" style="margin-top:30px;width:420px;padding:12px 14px;border-color:${SEL};box-shadow:4px 4px 0 ${SEL_SOFT}">
          <div class="lab" style="color:${SEL}">Selected import</div>
          <div class="mono" style="font-size:12.5px;margin-top:8px;font-weight:700">${esc(ev.file)}:${ev.line}:${ev.column}</div>
          <div class="mono" style="font-size:12.5px;margin-top:6px;background:${BG};padding:8px;line-height:1.4">${esc(ev.text)}</div>
          <div style="font-size:12px;color:${MUTED};margin-top:8px">report.ts imports graph-core. Runtime.</div>
        </div>
      </section>
      <section class="card" style="padding:16px 20px 18px;position:relative;width:${m.W + 40}px">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span class="lab">ARCHMAP, ${files.length} files, ${nImports} file-to-file imports</span><span class="lab">Row imports column</span></div>
        ${m.svg}
        <div style="font-size:12px;color:${MUTED};margin-top:8px">Analyzed at commit <span class="mono">${REAL.commit.slice(0, 7)}</span>. Files are ordered by path, so each package forms a block.</div>
      </section>
    </main>
  </div>`;
  return doc("C hero", 1440, body);
}

function cycleData() {
  const c = circular();
  const ids = ["file:a.ts", "file:b.ts", "file:c.ts", "file:d.ts"];
  const cells = new Map(
    c.edges.map((e) => [
      `${e.source}|${e.target}`,
      { typeOnly: e.dependencyClass === "type-only", evidence: e.evidence },
    ]),
  );
  const cycleSet = new Set(
    c.cycle.evidence.map((id) => {
      const e = c.edges.find((x) => x.id === id);
      return `${e.source}|${e.target}`;
    }),
  );
  return { c, ids, cells, cycleSet };
}

function miniGraph(w, h) {
  // a -> b -> c row, c -> a arc above. Same drawing used in both viewports.
  const nw = Math.min(120, (w - 40) / 3 - 24);
  const gap = (w - 3 * nw) / 4;
  const y = h / 2 + 10;
  const xs = [gap, gap * 2 + nw, gap * 3 + nw * 2];
  const nm = ["a.ts", "b.ts", "c.ts"];
  const nodes = nm
    .map(
      (n, i) =>
        `<g><rect x="${xs[i]}" y="${y}" width="${nw}" height="42" fill="${PANEL}" stroke="${AMBER}" stroke-width="2"/><text x="${xs[i] + 12}" y="${y + 26}" font-family="${MONO}" font-size="14" font-weight="700" fill="${INK}">${n}</text></g>`,
    )
    .join("");
  const lines =
    [0, 1]
      .map(
        (i) =>
          `<line x1="${xs[i] + nw}" y1="${y + 21}" x2="${xs[i + 1] - 3}" y2="${y + 21}" stroke="${AMBER}" stroke-width="2.2" marker-end="url(#am)"/>`,
      )
      .join("") +
    `<polyline points="${xs[2] + nw / 2},${y} ${xs[2] + nw / 2},${y - 44} ${xs[0] + nw / 2},${y - 44} ${xs[0] + nw / 2},${y - 3}" fill="none" stroke="${AMBER}" stroke-width="2.2" marker-end="url(#am)"/>`;
  return `<svg width="${w}" height="${h}"><defs><marker id="am" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 1 L10 5 L0 9z" fill="${AMBER}"/></marker></defs>${lines}${nodes}</svg>`;
}

async function workspaceDesktop() {
  const { c, ids, cells, cycleSet } = cycleData();
  const sel = { r: "file:c.ts", c: "file:a.ts" };
  const m = matrix({
    ids,
    label: (id) => id.replace("file:", ""),
    cells,
    cell: 96,
    labelW: 84,
    labelH: 86,
    sel,
    cycleSet,
    fontSize: 15,
  });
  const ev = cells.get(`${sel.r}|${sel.c}`).evidence;
  const evidenceRows = c.cycleEdges
    .map(
      (e) =>
        `<div style="padding:11px 0;border-top:1px solid ${LINE};${e.id === `file:c.ts|import|./a|1:1` ? `background:${SEL_SOFT};margin:0 -16px;padding:11px 16px` : ""}"><div class="mono" style="font-size:12.5px;font-weight:700">${esc(e.evidence.file)}:${e.evidence.line}:${e.evidence.column}</div><div class="mono" style="font-size:12.5px;margin-top:3px">${esc(e.evidence.text)}</div><div style="font-size:12px;color:${MUTED};margin-top:3px">${esc(e.source.replace("file:", ""))} imports ${esc(e.target.replace("file:", ""))}, runtime</div></div>`,
    )
    .join("");
  const body = `
  <div style="height:900px;display:flex;flex-direction:column;overflow:hidden">
    <header style="height:44px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:${PANEL};border-bottom:1px solid ${INK}">
      <div style="display:flex;align-items:center;gap:14px"><span style="font:700 13px ${SANS};letter-spacing:.2em">ARCHMAP</span><span style="color:${MUTED}">/</span><b style="font-size:14px">circular</b><span class="pill">Demonstration data</span></div>
      <div style="display:flex;gap:2px;font-size:13px"><span style="padding:7px 12px;background:${INK};color:#fff">Matrix and graph</span><span style="padding:7px 12px">Insights</span><span style="padding:7px 12px">Files</span><span style="padding:7px 12px">Report</span></div>
      <div style="display:flex;gap:8px;font-size:13px"><span style="padding:6px 12px;border:1px solid ${INK}">Share</span><span style="padding:6px 12px;border:1px solid ${INK}">Export</span></div>
    </header>
    <div style="flex:1;display:grid;grid-template-columns:1fr 420px;min-height:0">
      <section style="padding:24px 32px;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="lab" style="color:${AMBER}">Runtime cycle C1 / 3 of 4 modules</div><div class="lab">Row imports column</div></div>
        <div style="display:flex;gap:36px;margin-top:14px;align-items:flex-start">
          <div class="card" style="padding:10px 14px 8px">${m.svg}</div>
          <div style="flex:1;min-width:0"><div class="lab" style="margin-bottom:6px">Same imports as a graph</div><div class="card" style="padding:0">${miniGraph(330, 170)}</div>
          <p style="font-size:13px;line-height:1.5;color:${MUTED};margin-top:10px">${esc(c.cycle.explanation)} The amber cells are the three imports that close the loop. d.ts imports a.ts and is not part of it.</p></div>
        </div>
      </section>
      <aside style="background:${PANEL};border-left:1px solid ${INK};padding:20px 16px;overflow:hidden">
        <div class="lab" style="color:${SEL}">Selected cell</div>
        <div style="font:600 22px/1.2 ${SANS};margin:8px 0 12px"><span class="mono" style="font-size:19px">c.ts</span> imports <span class="mono" style="font-size:19px">a.ts</span></div>
        <div class="mono" style="font-size:13px;font-weight:700">${esc(ev.file)}:${ev.line}:${ev.column}</div>
        <div class="mono" style="font-size:14px;background:${BG};padding:10px;margin:8px 0 10px;border-left:3px solid ${SEL}">${esc(ev.text)}</div>
        <div style="font-size:12.5px;color:${MUTED}">Runtime import. This statement closes the cycle.</div>
        <div class="lab" style="margin:22px 0 4px">All evidence in this cycle (3)</div>${evidenceRows}
        <p style="font-size:12px;line-height:1.5;color:${MUTED};margin-top:16px;border-top:1px solid ${LINE};padding-top:10px">Potential change impact is computed from static imports only. Dynamic loading outside literal imports is not seen.</p>
      </aside>
    </div>
  </div>`;
  return doc("C workspace 1440", 1440, body);
}

async function workspaceMobile() {
  const { c, ids, cells, cycleSet } = cycleData();
  const sel = { r: "file:c.ts", c: "file:a.ts" };
  const m = matrix({
    ids,
    label: (id) => id.replace("file:", ""),
    cells,
    cell: 64,
    labelW: 54,
    labelH: 58,
    sel,
    cycleSet,
    fontSize: 13,
  });
  const ev = cells.get(`${sel.r}|${sel.c}`).evidence;
  const body = `
  <div style="height:844px;overflow:hidden;position:relative">
    <header style="height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;background:${PANEL};border-bottom:1px solid ${INK}"><span style="font:700 13px ${SANS};letter-spacing:.2em">ARCHMAP</span><b style="font-size:14px">circular</b><span style="font-size:20px">&#9776;</span></header>
    <div style="display:flex;background:${PANEL};border-bottom:1px solid ${INK};font-size:14px"><span style="flex:1;text-align:center;padding:12px;background:${INK};color:#fff">Matrix</span><span style="flex:1;text-align:center;padding:12px">Graph</span><span style="flex:1;text-align:center;padding:12px">List</span></div>
    <div style="padding:14px 16px 0"><div style="display:flex;justify-content:space-between"><span class="lab" style="color:${AMBER}">Runtime cycle C1</span><span class="lab">Row imports column</span></div>
    <div class="card" style="margin-top:10px;padding:6px 10px;width:fit-content">${m.svg}</div></div>
    <section style="position:absolute;left:0;right:0;bottom:0;height:370px;background:${PANEL};border-top:1px solid ${INK};padding:10px 16px">
      <div style="width:40px;height:4px;background:${INK};margin:0 auto 12px"></div>
      <div class="lab" style="color:${SEL}">Selected cell</div>
      <div style="font:600 20px/1.2 ${SANS};margin:6px 0 10px"><span class="mono" style="font-size:17px">c.ts</span> imports <span class="mono" style="font-size:17px">a.ts</span></div>
      <div class="mono" style="font-size:13px;font-weight:700">${esc(ev.file)}:${ev.line}:${ev.column}</div>
      <div class="mono" style="font-size:14px;background:${BG};padding:10px;margin:8px 0;border-left:3px solid ${SEL}">${esc(ev.text)}</div>
      <div style="font-size:12.5px;color:${MUTED};margin-bottom:14px">Runtime import. This statement closes the cycle.</div>
      <div style="display:flex;gap:10px"><span class="btn ghost" style="flex:1;text-align:center;padding:12px 8px">Previous in cycle</span><span class="btn" style="flex:1;text-align:center;padding:12px 8px">Next in cycle</span></div>
    </section>
  </div>`;
  void c;
  return doc("C workspace 390", 390, body);
}

async function progress() {
  const n = 14;
  const ids = Array.from({ length: n }, (_, i) => String(i));
  const m = matrix({
    ids,
    label: () => "",
    cells: new Map(),
    cell: 30,
    labelW: 12,
    labelH: 12,
    fontSize: 0,
    showLabelsTop: false,
  });
  const phases = [
    ["Queued", "Done"],
    ["Fetching", "Done"],
    ["Analyzing", "In progress"],
    ["Persisting", "Waiting"],
  ];
  const list = phases
    .map(
      (
        [p, s],
        i,
      ) => `<div style="display:grid;grid-template-columns:34px 1fr auto;align-items:center;padding:15px 0;border-top:${i ? "1px solid " + LINE : "1px solid " + INK};${s === "Waiting" ? "opacity:.5" : ""}">
      <svg width="16" height="16">${s === "Done" ? `<rect width="16" height="16" fill="${INK}"/>` : s === "In progress" ? `<rect x="1" y="1" width="14" height="14" fill="none" stroke="${SEL}" stroke-width="2.5"/>` : `<rect x="1" y="1" width="14" height="14" fill="none" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="3 2"/>`}</svg>
      <span style="font:${s === "In progress" ? 700 : 500} 18px ${SANS}">${p}</span><span class="lab" style="${s === "In progress" ? "color:" + SEL : ""}">${s}</span></div>`,
    )
    .join("");
  const body = `
  <div style="min-height:900px">
    <header style="height:44px;display:flex;align-items:center;padding:0 16px;background:${PANEL};border-bottom:1px solid ${INK}"><span style="font:700 13px ${SANS};letter-spacing:.2em">ARCHMAP</span><span style="margin:0 14px;color:${MUTED}">/</span><b style="font-size:14px">mock-owner/mock-repo</b></header>
    <main style="display:grid;grid-template-columns:1fr 520px;gap:64px;padding:72px 64px">
      <section><div class="lab">The matrix is empty until the analysis is saved</div><div class="card" style="margin-top:12px;padding:8px;width:fit-content;border-style:dashed">${m.svg}</div></section>
      <section>
        <div class="lab" style="color:${SEL}">Analysis in progress</div>
        <h1 style="font:600 40px/1.1 ${SANS};letter-spacing:-.02em;margin:14px 0 14px">Analyzing mock-owner/mock-repo</h1>
        <p style="font-size:16px;line-height:1.55;color:#2c3645;margin-bottom:28px">ARCHMAP downloaded the repository and is reading each file. Results appear when the analysis is saved. Nothing here is an estimate: you see the real phase and the time elapsed.</p>
        ${list}
        <div style="margin-top:28px;display:flex;gap:16px;align-items:center"><span class="btn ghost">Cancel analysis</span><span class="mono" style="font-size:13px;color:${MUTED}">Elapsed 0:14</span></div>
      </section>
    </main>
  </div>`;
  return doc("C progress", 1440, body);
}

export const concept = {
  id: "c-switchboard",
  name: "C. Switchboard",
  pages: async () => ({
    "hero-1440": [1440, 900, await hero()],
    "workspace-1440": [1440, 900, await workspaceDesktop()],
    "workspace-390": [390, 844, await workspaceMobile()],
    "progress-1440": [1440, 900, await progress()],
  }),
};
