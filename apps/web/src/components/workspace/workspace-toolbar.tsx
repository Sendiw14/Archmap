import type { RefObject } from "react";
import Link from "next/link";
import {
  CircleHelp,
  FileImage,
  Maximize,
  Minimize,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  ScanSearch,
  Terminal,
} from "lucide-react";
import type { DemoSample } from "../../lib/graph/samples";
import { Segmented } from "../ui/segmented";

export type View = "graph" | "list";

/**
 * View switch and canvas actions. On wide screens in the graph view it floats over the canvas, so the
 * canvas starts 112 px from the top of the page (quality contract); elsewhere it sits above the content.
 */
export function WorkspaceToolbar({
  floating,
  view,
  onView,
  onFit,
  onReset,
  onExport,
  showDetails,
  onDetails,
  wide,
  docked,
  leftOpen,
  onLeft,
  rightOpen,
  onRight,
  fullscreen,
  fullscreenRef,
  onFullscreen,
  demo,
}: {
  floating: boolean;
  view: View | null;
  onView: (v: View) => void;
  onFit: () => void;
  onReset: () => void;
  onExport: () => void;
  showDetails: boolean;
  onDetails: () => void;
  wide: boolean;
  docked: boolean;
  leftOpen: boolean;
  onLeft: () => void;
  rightOpen: boolean;
  onRight: () => void;
  fullscreen: boolean;
  fullscreenRef: RefObject<HTMLButtonElement | null>;
  onFullscreen: () => void;
  demo?: {
    samples: DemoSample[];
    sampleId: string;
    onSampleChange: (id: string) => void;
    onWalkthrough: () => void;
    basePath: string;
  };
}) {
  return (
    <div
      role="toolbar"
      aria-label="Workspace tools"
      className={
        floating
          ? "absolute left-2 right-2 top-2 z-20 flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-bg/95 p-1.5 shadow-sm backdrop-blur-sm"
          : "flex flex-wrap items-center gap-2 border-b border-line bg-bg px-4 py-2 sm:px-6"
      }
    >
      {demo && (
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label htmlFor="sample" className={floating ? "sr-only" : "am-eyebrow flex-none"}>
            Sample
          </label>
          <select
            id="sample"
            className={
              floating
                ? "am-field min-w-0 flex-1 sm:w-[12rem] sm:flex-none"
                : "am-field min-w-0 flex-1 sm:w-[16rem] sm:flex-none"
            }
            value={demo.sampleId}
            onChange={(e) => demo.onSampleChange(e.target.value)}
          >
            {demo.samples.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <Segmented
        label="View"
        value={view ?? "graph"}
        onChange={(v) => onView(v as View)}
        options={[
          { id: "graph", label: "Graph" },
          { id: "list", label: "Ledger" },
        ]}
      />
      {view === "graph" && (
        <button
          type="button"
          className="am-btn am-btn-quiet"
          onClick={onFit}
          title="Reset the view to the default framing (F)"
        >
          <ScanSearch size={16} aria-hidden="true" />{" "}
          <span className={floating ? "sr-only" : "max-sm:sr-only"}>Fit</span>
        </button>
      )}
      <button type="button" className="am-btn am-btn-quiet" onClick={onReset}>
        <RotateCcw size={16} aria-hidden="true" /> <span className="max-sm:sr-only">Reset</span>
      </button>
      {view === "graph" && (
        <button
          type="button"
          className="am-btn am-btn-quiet"
          onClick={onExport}
          title="Download the graph as it is drawn now as a sanitized SVG"
        >
          <FileImage size={16} aria-hidden="true" />{" "}
          <span className={floating ? "sr-only" : "max-sm:sr-only"}>Export SVG</span>
        </button>
      )}
      {showDetails && (
        <button type="button" className="am-btn" onClick={onDetails}>
          <PanelRightOpen size={16} aria-hidden="true" /> Details
        </button>
      )}
      <div className="ml-auto flex flex-wrap gap-1">
        {demo && !floating && (
          <>
            <button type="button" className="am-btn am-btn-quiet" onClick={demo.onWalkthrough}>
              <CircleHelp size={16} aria-hidden="true" />{" "}
              <span className="max-sm:sr-only">Walkthrough</span>
            </button>
            <Link href={demo.basePath} className="am-btn am-btn-quiet max-lg:hidden">
              <ScanSearch size={16} aria-hidden="true" /> Full workspace
            </Link>
            <Link href="/import" className="am-btn am-btn-primary max-md:hidden">
              <Terminal size={16} aria-hidden="true" /> Analyze your own repo
            </Link>
          </>
        )}
        {wide && (
          <button
            type="button"
            className="am-btn am-btn-quiet"
            aria-pressed={leftOpen}
            onClick={onLeft}
            aria-label={leftOpen ? "Hide the explorer panel" : "Show the explorer panel"}
            title={leftOpen ? "Hide the explorer panel" : "Show the explorer panel"}
          >
            {leftOpen ? (
              <PanelLeftClose size={16} aria-hidden="true" />
            ) : (
              <PanelLeftOpen size={16} aria-hidden="true" />
            )}
          </button>
        )}
        {docked && (
          <button
            type="button"
            className="am-btn am-btn-quiet"
            aria-pressed={rightOpen}
            onClick={onRight}
            aria-label={rightOpen ? "Hide the inspector" : "Show the inspector"}
            title={rightOpen ? "Hide the inspector" : "Show the inspector"}
          >
            {rightOpen ? (
              <PanelRightClose size={16} aria-hidden="true" />
            ) : (
              <PanelRightOpen size={16} aria-hidden="true" />
            )}
          </button>
        )}
        <button
          ref={fullscreenRef}
          type="button"
          className="am-btn am-btn-quiet"
          aria-pressed={fullscreen}
          onClick={onFullscreen}
          aria-label={fullscreen ? "Leave full screen" : "Full screen"}
          title={fullscreen ? "Leave full screen (Esc)" : "Full screen"}
        >
          {fullscreen ? (
            <Minimize size={16} aria-hidden="true" />
          ) : (
            <Maximize size={16} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
