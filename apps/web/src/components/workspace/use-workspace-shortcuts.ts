import { useEffect, type RefObject } from "react";

/**
 * Workspace keyboard shortcuts: `/` focuses search, `F` fits the graph, `?` opens help, Escape leaves
 * full screen then clears the selection. Ignored while typing or while a dialog is open.
 */
export function useWorkspaceShortcuts(opts: {
  searchInput: RefObject<HTMLInputElement | null>;
  query: string;
  fullscreen: boolean;
  hasSelection: boolean;
  graphView: boolean;
  onLeaveFullscreen: () => void;
  onClearSelection: () => void;
  onFit: () => void;
  onHelp: () => void;
  onFocusSearch: () => void;
}) {
  const {
    searchInput,
    query,
    fullscreen,
    hasSelection,
    graphView,
    onLeaveFullscreen,
    onClearSelection,
    onFit,
    onHelp,
    onFocusSearch,
  } = opts;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const typing =
        !!t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable);
      const dialogOpen = !!document.querySelector('[role="dialog"]');
      if (e.key === "Escape") {
        if (dialogOpen) return;
        if (query && t === searchInput.current) return; // the search box handles its own Escape
        if (fullscreen) onLeaveFullscreen();
        else if (hasSelection) onClearSelection();
        return;
      }
      if (typing || dialogOpen) return;
      if (e.key === "/") {
        e.preventDefault();
        onFocusSearch();
      } else if (e.key === "f" || e.key === "F") {
        if (graphView) onFit();
      } else if (e.key === "?") onHelp();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    searchInput,
    query,
    fullscreen,
    hasSelection,
    graphView,
    onLeaveFullscreen,
    onClearSelection,
    onFit,
    onHelp,
    onFocusSearch,
  ]);
}
