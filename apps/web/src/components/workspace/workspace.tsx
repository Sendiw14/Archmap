"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ArchmapGraph } from "@archmap/graph-schema";
import type { AnalysisMeta } from "../../lib/analysis-source";
import type { DemoSample } from "../../lib/graph/samples";
import {
  computeHighlight,
  DEFAULT_FILTERS,
  mostImportedFile,
  type CycleItem,
  type Direction,
  type Focus,
  type ViewFilters,
} from "../../lib/graph/model";
import type { LayoutDirection } from "../../lib/graph/layout-input";
import {
  collapseAround,
  expandAll,
  expandTo,
  isLarge,
  MAX_FILE_LEVEL_NODES,
  type GroupingMode,
} from "../../lib/workspace/aggregate";
import { allBranchIds, findTreeNode } from "../../lib/workspace/tree";
import { downloadText, safeFileStem } from "../../lib/download";
import { formatCount, plural } from "../../lib/format";
import { useMediaQuery } from "../../hooks/use-media-query";
import { useToast } from "../ui/toast";
import { Drawer } from "./drawer";
import { GraphCanvas } from "./graph-canvas";
import { HelpDialog } from "../analysis/help-dialog";
import { Inspector } from "./inspector";
import { LeftPanel } from "./left-panel";
import { ModuleList } from "./module-list";
import { Splitter } from "./splitter";
import { Tour, type TourAction } from "./tour";
import { DemoBanner } from "./demo-banner";
import { useWorkspaceModel } from "./use-workspace-model";
import { useWorkspaceShortcuts } from "./use-workspace-shortcuts";
import { WorkspaceToolbar, type View } from "./workspace-toolbar";

export interface WorkspaceDemo {
  samples: DemoSample[];
  sampleId: string;
  onSampleChange: (id: string, opts?: { openCycle?: boolean }) => void;
  /** When false the walkthrough never opens by itself (E2E, repeat visits). */
  autoTour?: boolean;
}

export interface WorkspaceProps {
  graph: ArchmapGraph;
  meta: AnalysisMeta;
  /** Present only on /demo: sample picker, walkthrough, provenance banner. */
  demo?: WorkspaceDemo;
  /** `/analyses/<id>`: used for links to Files and Report. */
  basePath: string;
  initialNode?: string | null;
  initialCycle?: string | null;
}

const TOUR_KEY = "archmap.demo.tour-dismissed";
const LEFT_MIN = 240;
const LEFT_MAX = 480;

export function Workspace({
  graph,
  meta,
  demo,
  basePath,
  initialNode,
  initialCycle,
}: WorkspaceProps) {
  const notify = useToast();
  const wide = useMediaQuery("(min-width: 768px)");
  // the toolbar floats over the canvas only where one row of it fits beside both side panels
  const roomy = useMediaQuery("(min-width: 1400px)");
  const docked = useMediaQuery("(min-width: 1024px)");

  const [view, setView] = useState<View | null>(null);
  const [filters, setFilters] = useState<ViewFilters>(DEFAULT_FILTERS);
  const [direction, setDirection] = useState<Direction>("both");
  const [grouping, setGrouping] = useState<GroupingMode>("auto");
  const [layoutDir, setLayoutDir] = useState<LayoutDirection>("RIGHT");
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [expandedState, setExpandedState] = useState<{ key: string; set: Set<string> } | null>(
    null,
  );
  const [treeState, setTreeState] = useState<{ key: string; set: Set<string> } | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [mobileSections, setMobileSections] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [leftWidth, setLeftWidth] = useState(300);
  const [helpOpen, setHelpOpen] = useState(false);
  const [fitSeq, setFitSeq] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{ ids: string[]; seq: number } | null>(null);
  const [status, setStatus] = useState("");
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [tourFocus, setTourFocus] = useState(false);

  const searchInput = useRef<HTMLInputElement>(null);
  const exportRef = useRef<(() => string) | null>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);

  const {
    vg,
    cycles,
    cycleNodeIds,
    fileCount,
    fileLevelAllowed,
    effGroup,
    stateKey,
    treeKey,
    tree,
    ancestors,
    expanded,
    display,
    treeOpen,
    hits,
    hitMap,
    matchIds,
    treeRows,
    rows,
    selectedId,
    inspection,
    impact,
    cycle,
    kindOf,
    pathOf,
  } = useWorkspaceModel(graph, { filters, grouping, expandedState, treeState, query, focus });
  const setExpanded = useCallback(
    (set: Set<string>) => setExpandedState({ key: stateKey, set }),
    [stateKey],
  );
  const setTreeOpen = useCallback(
    (set: Set<string>) => setTreeState({ key: treeKey, set }),
    [treeKey],
  );

  // ------------------------------------------------------------------ actions
  const requestFocus = useCallback(
    (ids: string[]) => setFocusRequest((r) => ({ ids, seq: (r?.seq ?? 0) + 1 })),
    [],
  );

  const revealInTree = useCallback(
    (nodeId: string) => {
      const chain = ancestors.get(nodeId);
      if (!chain?.length || chain.every((a) => treeOpen.has(a))) return;
      setTreeOpen(new Set([...treeOpen, ...chain]));
    },
    [ancestors, treeOpen, setTreeOpen],
  );

  const selectModule = useCallback(
    (id: string, opts: { reveal?: boolean } = {}) => {
      setFocus({ kind: "node", id });
      if (!docked) setInspectorOpen(true);
      revealInTree(id);
      if (effGroup !== "none" && display.itemOf.get(id) !== id)
        setExpanded(expandTo(expanded, ancestors, id));
      else if (opts.reveal)
        requestFocus([
          ...computeHighlight(display, { kind: "node", id }, graph.findings, {
            itemOf: display.itemOf,
          }).nodes.keys(),
        ]);
    },
    [
      docked,
      revealInTree,
      effGroup,
      display,
      expanded,
      ancestors,
      setExpanded,
      requestFocus,
      graph.findings,
    ],
  );

  const expandGroup = useCallback(
    (id: string) => {
      const g = display.nodeById.get(id);
      setExpanded(new Set([...expanded, id]));
      setStatus(
        `Expanded ${g?.displayName ?? "group"}: ${plural(g?.memberCount ?? 0, "module")} now shown individually.`,
      );
    },
    [display, expanded, setExpanded],
  );

  const selectCycle = useCallback(
    (item: CycleItem) => {
      if (item.usesTypeOnly) setFilters((f) => (f.showTypeOnly ? f : { ...f, showTypeOnly: true }));
      setFocus({ kind: "cycle", id: item.id });
      // make every member individually visible
      if (effGroup !== "none") {
        const next = new Set(expanded);
        for (const m of item.members) for (const a of ancestors.get(m.id) ?? []) next.add(a);
        setExpanded(next);
      }
      requestFocus(item.members.map((m) => m.id));
      if (!docked) setInspectorOpen(true);
    },
    [docked, effGroup, expanded, ancestors, setExpanded, requestFocus],
  );

  const clearSelection = useCallback(() => setFocus(null), []);

  const resetAll = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setDirection("both");
    setGrouping("auto");
    setLayoutDir("RIGHT");
    setExpandedState(null);
    setTreeState(null);
    setQuery("");
    setFocus(null);
    setInspectorOpen(false);
    setFocusRequest(null);
    setFitSeq((n) => n + 1);
    setStatus("View reset: filters, grouping, search and selection cleared.");
  }, []);

  const chooseHit = (id: string) => selectModule(id, { reveal: true });

  const toggleFilter = (key: keyof ViewFilters) => {
    const next = { ...filters, [key]: !filters[key] };
    setFilters(next);
    if (
      key === "showExternals" &&
      !next.showExternals &&
      selectedId &&
      graph.nodes.find((n) => n.id === selectedId)?.kind !== "file"
    )
      setFocus(null);
  };

  const toggleTreeBranch = (id: string) => {
    const next = new Set(treeOpen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setTreeOpen(next);
  };

  const collapseSelectionGroup = useMemo(() => {
    if (effGroup === "none" || !selectedId) return null;
    const { collapsed } = collapseAround(expanded, ancestors, selectedId);
    if (!collapsed) return null;
    const node = findTreeNode(tree, collapsed);
    return {
      name: node?.label ?? "group",
      onCollapse: () => {
        const res = collapseAround(expanded, ancestors, selectedId);
        setExpanded(res.next);
        setStatus(`Collapsed ${node?.label ?? "group"}.`);
      },
    };
  }, [effGroup, selectedId, expanded, ancestors, tree, setExpanded]);

  const exportSvg = () => {
    const svg = exportRef.current?.();
    if (!svg) {
      notify("The graph is not ready to export yet.", "error");
      return;
    }
    downloadText(`archmap-${safeFileStem(meta.id)}-graph.svg`, svg, "image/svg+xml");
    notify("SVG downloaded. It contains only drawn shapes and escaped text.");
  };

  const toggleFullscreen = () => {
    setFullscreen((f) => !f);
    setStatus(fullscreen ? "Left full screen." : "Graph is full screen. Press Escape to leave.");
  };

  // ------------------------------------------------------------------ effects
  // responsive default: list on phones, graph elsewhere. Decided once.
  useEffect(() => {
    setView(window.matchMedia("(min-width: 768px)").matches ? "graph" : "list");
    if (!demo) return;
    try {
      if (
        demo.autoTour !== false &&
        localStorage.getItem(TOUR_KEY) !== "1" &&
        window.matchMedia("(min-width: 768px)").matches
      )
        setTourStep(0);
    } catch {
      /* storage unavailable: skip the auto-open */
    }
    // once on mount
  }, []);

  // deep links: ?node= and ?cycle=
  const appliedDeepLink = useRef(false);
  useEffect(() => {
    if (appliedDeepLink.current || view === null) return;
    appliedDeepLink.current = true;
    if (initialNode && vg.nodeById.has(initialNode)) {
      selectModule(initialNode, { reveal: true });
    } else if (initialCycle) {
      const c = initialCycle === "first" ? cycles[0] : cycles.find((x) => x.id === initialCycle);
      if (c) selectCycle(c);
    }
  }, [view, initialNode, initialCycle, vg, cycles, selectModule, selectCycle]);

  // announcements for state that is otherwise only visual
  useEffect(() => {
    if (inspection)
      setStatus(
        `Selected ${inspection.node.path}. Imports ${inspection.outgoing.length} modules, imported by ${inspection.incoming.length}.`,
      );
    else if (cycle)
      setStatus(`${cycle.title} selected: ${cycle.members.map((m) => m.displayName).join(", ")}.`);
  }, [inspection, cycle]);

  useWorkspaceShortcuts({
    searchInput,
    query,
    fullscreen,
    hasSelection: focus !== null,
    graphView: view === "graph",
    onLeaveFullscreen: () => setFullscreen(false),
    onClearSelection: clearSelection,
    onFit: () => setFitSeq((n) => n + 1),
    onHelp: () => setHelpOpen(true),
    onFocusSearch: () => {
      if (!leftOpen && wide) setLeftOpen(true);
      setTimeout(() => searchInput.current?.focus(), 0);
    },
  });

  // the page behind a full-screen graph must not scroll
  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [fullscreen]);

  // ------------------------------------------------------------------ demo tour
  const closeTour = () => {
    setTourStep(null);
    try {
      localStorage.setItem(TOUR_KEY, "1");
    } catch {
      /* the tour simply shows again next visit */
    }
  };
  const runTourAction = (a: TourAction) => {
    if (a === "show-list") setView("list");
    else if (a === "select-example") {
      const id = mostImportedFile(vg);
      if (id) selectModule(id, { reveal: true });
    } else if (a === "open-circular") demo?.onSampleChange("circular", { openCycle: true });
  };

  // ------------------------------------------------------------------ render pieces
  const hiddenCount = vg.hidden.externalEdges + vg.hidden.typeOnlyEdges;
  const groupingSummary =
    effGroup === "none"
      ? `Every module is drawn on its own. Automatic grouping starts above ${formatCount(400)} files.`
      : `${plural(vg.nodes.length, "module")} drawn as ${plural(display.nodes.length, "item")} (${plural(display.groups, "group")}), grouped by ${effGroup === "package" ? "package" : "folder"}. Click a group to expand it.`;

  const inspectorEl = (
    <Inspector
      focus={focus}
      inspection={inspection}
      impact={impact}
      cycle={cycle}
      cycles={cycles}
      filters={filters}
      onSelectNode={(id) => selectModule(id, { reveal: true })}
      onSelectCycle={(id) => {
        const c = cycles.find((x) => x.id === id);
        if (c) selectCycle(c);
      }}
      onClear={() => {
        clearSelection();
        setInspectorOpen(false);
      }}
      filesHref={(id) => `${basePath}/files?node=${encodeURIComponent(id)}`}
      group={collapseSelectionGroup}
    />
  );

  const mobileDrawerOpen = !docked && inspectorOpen && (inspection || cycle);
  const sectionsHidden = !wide && !mobileSections;
  const panelProps = {
    searchInputRef: searchInput,
    query,
    onQueryChange: setQuery,
    hits,
    showSearchResults: view === "graph",
    onChooseHit: chooseHit,
    rows: treeRows,
    kindOf,
    pathOf,
    selectedNodeId: selectedId,
    onToggleTree: toggleTreeBranch,
    onSelectLeaf: (id: string) => selectModule(id, { reveal: true }),
    onExpandTree: () => setTreeOpen(allBranchIds(tree)),
    onCollapseTree: () => setTreeOpen(new Set()),
    cycleNodeIds,
    filters,
    onToggleFilter: toggleFilter,
    direction,
    onDirection: setDirection,
    grouping,
    onGrouping: (g: GroupingMode) => {
      setGrouping(g);
      setExpandedState(null);
    },
    fileLevelAllowed,
    groupingSummary,
    layoutDirection: layoutDir,
    onLayoutDirection: setLayoutDir,
    cycles,
    activeCycleId: cycle?.id ?? null,
    onSelectCycle: selectCycle,
    unresolved: vg.unresolved,
  };

  const cols = [
    wide && leftOpen ? `${leftWidth}px 8px` : "",
    "minmax(0,1fr)",
    docked && rightOpen ? "360px" : "",
  ]
    .filter(Boolean)
    .join(" ");

  // On wide screens the graph view carries its toolbar over the canvas (112 px chrome target).
  const floatingToolbar = view === "graph" && roomy && vg.nodes.length > 0;
  const toolbarEl = (
    <WorkspaceToolbar
      floating={floatingToolbar}
      view={view}
      onView={setView}
      onFit={() => setFitSeq((n) => n + 1)}
      onReset={resetAll}
      onExport={exportSvg}
      showDetails={!docked && !!(inspection || cycle) && !inspectorOpen}
      onDetails={() => setInspectorOpen(true)}
      wide={wide}
      docked={docked}
      leftOpen={leftOpen}
      onLeft={() => setLeftOpen((o) => !o)}
      rightOpen={rightOpen}
      onRight={() => setRightOpen((o) => !o)}
      fullscreen={fullscreen}
      fullscreenRef={fullscreenButton}
      onFullscreen={toggleFullscreen}
      demo={
        demo && {
          samples: demo.samples,
          sampleId: demo.sampleId,
          onSampleChange: demo.onSampleChange,
          onWalkthrough: () => {
            setTourFocus(true);
            setTourStep(0);
          },
          basePath,
        }
      }
    />
  );

  return (
    <div
      className={
        fullscreen ? "fixed inset-0 z-[55] flex flex-col bg-bg" : "flex min-h-0 flex-1 flex-col"
      }
    >
      <div className="sr-only-live" role="status" aria-live="polite">
        {status}
      </div>

      {demo && (
        <>
          <DemoBanner
            sample={meta.sample}
            graph={graph}
            basePath={basePath}
            actions={floatingToolbar}
            onWalkthrough={() => {
              setTourFocus(true);
              setTourStep(0);
            }}
          />
          {tourStep !== null && (
            <Tour
              step={tourStep}
              onStep={setTourStep}
              onClose={closeTour}
              onAction={runTourAction}
              focusOnMount={tourFocus}
            />
          )}
        </>
      )}

      {!floatingToolbar && toolbarEl}

      <div
        className="grid min-h-0 flex-1 md:[grid-template-columns:var(--am-cols)]"
        style={{ "--am-cols": cols } as React.CSSProperties}
      >
        {/* left panel */}
        {(wide ? leftOpen : true) && (
          <aside
            aria-label="Search, explorer and view options"
            className="flex min-h-0 flex-col border-b border-line bg-bg p-4 md:overflow-hidden md:border-b-0"
          >
            <LeftPanel
              {...panelProps}
              sectionsHidden={sectionsHidden}
              afterSearch={
                !wide ? (
                  <button
                    type="button"
                    className="am-btn w-full justify-between"
                    aria-expanded={mobileSections}
                    onClick={() => setMobileSections((o) => !o)}
                  >
                    Explorer, view options and cycles
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={mobileSections ? "rotate-180" : ""}
                    />
                  </button>
                ) : null
              }
            />
          </aside>
        )}
        {wide && leftOpen && (
          <Splitter
            value={leftWidth}
            min={LEFT_MIN}
            max={LEFT_MAX}
            onChange={setLeftWidth}
            label="Resize the explorer panel"
          />
        )}

        {/* centre */}
        <section
          aria-label={view === "list" ? "Module list" : "Graph"}
          className="flex min-h-0 min-w-0 flex-col bg-surface"
        >
          <div
            className={
              view === "graph"
                ? "relative h-[68dvh] min-h-[380px] lg:h-auto lg:min-h-0 lg:flex-1"
                : "min-h-0 flex-1 bg-bg lg:overflow-y-auto"
            }
          >
            {floatingToolbar && toolbarEl}
            {view === null ? (
              <div
                role="status"
                className="grid h-full min-h-[68dvh] place-items-center p-6 text-sm text-muted lg:min-h-[240px]"
              >
                Preparing the workspace&hellip;
              </div>
            ) : vg.nodes.length === 0 ? (
              <div className="grid h-full min-h-[240px] place-items-center p-6 text-center text-sm text-muted">
                <div>
                  <p className="font-display text-base font-semibold text-ink">
                    No modules to show
                  </p>
                  <p className="mt-1 max-w-sm">
                    This analysis has no modules
                    {!filters.showExternals && " visible with the current filters"}.
                  </p>
                </div>
              </div>
            ) : view === "graph" ? (
              <GraphCanvas
                display={display}
                focus={focus}
                findings={graph.findings}
                direction={direction}
                layoutDirection={layoutDir}
                matchIds={matchIds}
                onSelectModule={(id) => selectModule(id)}
                onExpandGroup={expandGroup}
                onClear={clearSelection}
                fitSeq={fitSeq}
                focusRequest={focusRequest}
                exportRef={exportRef}
                exportTitle={`ARCHMAP dependency graph: ${meta.repoLabel}`}
              />
            ) : (
              <ModuleList
                rows={rows}
                hits={hitMap}
                selectedId={selectedId}
                onSelect={(id) => selectModule(id)}
                caption={`Modules in ${meta.repoLabel} with their import counts`}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line bg-bg px-4 py-1.5 text-[13px] text-muted">
            <p className="min-w-0">
              {display.groups > 0 && view === "graph" ? (
                <>
                  {formatCount(vg.nodes.length)} modules drawn as{" "}
                  {formatCount(display.nodes.length)} items ({plural(display.groups, "group")})
                </>
              ) : (
                <>{formatCount(vg.nodes.length)} modules</>
              )}
              , {formatCount(vg.drawn.length)}{" "}
              {vg.drawn.length === 1 ? "dependency" : "dependencies"}
              {vg.unresolved.length > 0 && <>, {formatCount(vg.unresolved.length)} unresolved</>}
              {hiddenCount > 0 && (
                <>
                  . {hiddenCount} {hiddenCount === 1 ? "import is" : "imports are"} hidden by
                  filters
                </>
              )}
              {view === "graph" && !wide && (
                <>
                  . Pinch to zoom, or{" "}
                  <button
                    type="button"
                    className="font-medium text-primary-strong underline underline-offset-2"
                    onClick={() => setView("list")}
                  >
                    use the ledger
                  </button>
                  .
                </>
              )}
            </p>
            {view === "graph" && effGroup !== "none" && (
              <span className="ml-auto flex gap-1">
                <button
                  type="button"
                  className="am-btn am-btn-sm"
                  onClick={() => setExpandedState(null)}
                >
                  Reset groups
                </button>
                <button
                  type="button"
                  className="am-btn am-btn-sm"
                  disabled={!fileLevelAllowed}
                  title={
                    fileLevelAllowed
                      ? "Show every module individually"
                      : `Too many modules to draw at once (limit ${formatCount(MAX_FILE_LEVEL_NODES)})`
                  }
                  onClick={() => setExpanded(expandAll(tree))}
                >
                  Expand all
                </button>
              </span>
            )}
          </div>
          {view === "graph" && effGroup !== "none" && isLarge(fileCount) && (
            <p className="border-t border-line bg-primary-soft px-4 py-1.5 text-[13px]">
              Large graph: starting grouped by {effGroup === "package" ? "package" : "folder"}.
              Click or press Enter on a group to expand it. Search and the explorer reveal
              individual modules.
            </p>
          )}
        </section>

        {/* docked inspector */}
        {docked && rightOpen && (
          <aside
            aria-label="Inspector"
            className="min-h-0 overflow-y-auto border-l border-line bg-bg p-4"
          >
            <h2 className="am-eyebrow mb-3">Inspector</h2>
            {inspectorEl}
          </aside>
        )}
      </div>

      {mobileDrawerOpen && (
        <Drawer label="Inspector" onClose={() => setInspectorOpen(false)}>
          {inspectorEl}
        </Drawer>
      )}
      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
