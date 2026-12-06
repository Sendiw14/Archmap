import { useCallback, useMemo } from "react";
import type { ArchmapGraph } from "@archmap/graph-schema";
import {
  cycleItems,
  deriveVisible,
  inspectNode,
  moduleRows,
  type Focus,
  type ViewFilters,
} from "../../lib/graph/model";
import { buildSearchIndex, searchPaths } from "../../lib/graph/search";
import { buildImpactIndex, impactView } from "../../lib/graph/impact";
import {
  deriveDisplay,
  effectiveGrouping,
  initialExpanded,
  MAX_FILE_LEVEL_NODES,
  ungroupedDisplay,
  type GroupingMode,
} from "../../lib/workspace/aggregate";
import { allBranchIds, ancestorMap, buildTree, flattenTree } from "../../lib/workspace/tree";

type Keyed = { key: string; set: Set<string> } | null;

/**
 * Everything the workspace shows, derived from the graph and the user's choices. Pure derivation: the
 * state itself (filters, grouping, expansion, search, selection) stays in the component.
 */
export function useWorkspaceModel(
  graph: ArchmapGraph,
  s: {
    filters: ViewFilters;
    grouping: GroupingMode;
    expandedState: Keyed;
    treeState: Keyed;
    query: string;
    focus: Focus | null;
  },
) {
  const { filters, grouping, expandedState, treeState, query, focus } = s;
  const vg = useMemo(() => deriveVisible(graph, filters), [graph, filters]);
  const cycles = useMemo(() => cycleItems(graph), [graph]);
  const cycleNodeIds = useMemo(
    () => new Set(cycles.flatMap((c) => c.members.map((m) => m.id))),
    [cycles],
  );
  const impactIndex = useMemo(() => buildImpactIndex(graph, filters), [graph, filters]);

  const fileCount = useMemo(() => vg.nodes.filter((n) => n.kind === "file").length, [vg]);
  const requested = effectiveGrouping(grouping, fileCount);
  const fileLevelAllowed = vg.nodes.length <= MAX_FILE_LEVEL_NODES;
  const effGroup = requested === "none" && !fileLevelAllowed ? "directory" : requested;
  const treeGroupBy = effGroup === "package" ? "package" : "directory";

  const tree = useMemo(() => buildTree(vg.nodes, treeGroupBy), [vg.nodes, treeGroupBy]);
  const ancestors = useMemo(() => ancestorMap(tree), [tree]);
  const stateKey = `${effGroup}|${graph.metadata.analysisId}`;
  const defaultExpanded = useMemo(
    () => (effGroup === "none" ? new Set<string>() : initialExpanded(tree)),
    [tree, effGroup],
  );
  const expanded = expandedState?.key === stateKey ? expandedState.set : defaultExpanded;

  const display = useMemo(
    () => (effGroup === "none" ? ungroupedDisplay(vg) : deriveDisplay(vg, tree, expanded)),
    [vg, tree, expanded, effGroup],
  );

  const treeKey = `${treeGroupBy}|${graph.metadata.analysisId}`;
  const defaultTreeOpen = useMemo(
    () =>
      tree.count <= 120
        ? allBranchIds(tree)
        : new Set(tree.children.filter((c) => c.nodeId === undefined).map((c) => c.id)),
    [tree],
  );
  const treeOpen = treeState?.key === treeKey ? treeState.set : defaultTreeOpen;

  const searchIndex = useMemo(() => buildSearchIndex(vg.nodes), [vg]);
  const hits = useMemo(
    () => (query.trim() ? searchPaths(searchIndex, query, 500) : []),
    [searchIndex, query],
  );
  const hitMap = useMemo(
    () => (query.trim() ? new Map(hits.map((h) => [h.id, h])) : null),
    [hits, query],
  );
  const matchIds = useMemo(() => (hitMap ? new Set(hitMap.keys()) : null), [hitMap]);

  const treeRows = useMemo(() => flattenTree(tree, treeOpen, matchIds), [tree, treeOpen, matchIds]);
  const rows = useMemo(() => {
    const all = moduleRows(vg);
    return hitMap ? all.filter((r) => hitMap.has(r.id)) : all;
  }, [vg, hitMap]);

  const selectedId = focus?.kind === "node" ? focus.id : null;
  const inspection = useMemo(
    () => (selectedId ? inspectNode(graph, vg, selectedId) : null),
    [graph, vg, selectedId],
  );
  const impact = useMemo(
    () => (selectedId ? impactView(impactIndex, vg, selectedId) : null),
    [vg, impactIndex, selectedId],
  );
  const cycle = focus?.kind === "cycle" ? (cycles.find((c) => c.id === focus.id) ?? null) : null;

  const kindOf = useCallback(
    (id: string) => (vg.nodeById.get(id)?.kind ?? "file") as "file" | "external" | "builtin",
    [vg],
  );
  const pathOf = useCallback((id: string) => vg.nodeById.get(id)?.path ?? id, [vg]);

  return {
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
  };
}
