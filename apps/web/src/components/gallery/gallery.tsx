"use client";

import { useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { Dialog } from "../ui/dialog";
import { Segmented } from "../ui/segmented";
import { Tabs, tabPanelProps } from "../ui/tabs";
import { Tooltip } from "../ui/tooltip";
import { useToast } from "../ui/toast";
import { CopyButton } from "../ui/copy-button";
import { Badge, Breadcrumbs, Callout, Kbd, Skeleton, Spinner, StateCard } from "../ui/primitives";

type Density = "comfortable" | "compact";

function Section({
  id,
  title,
  contract,
  children,
}: {
  id: string;
  title: string;
  contract: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      data-gallery-section={id}
      className="border-t border-line py-8"
    >
      <h2 id={`${id}-h`} className="font-display text-2xl">
        {title}
      </h2>
      <p className="mt-1 max-w-2xl text-[14px] text-muted">{contract}</p>
      <div className="mt-5 flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}

function Labelled({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <figure className="m-0 flex flex-col gap-2">
      {children}
      <figcaption className="text-[12px] text-muted">{name}</figcaption>
    </figure>
  );
}

/** Every primitive in every state, in both densities. Not shipped: see next.config.ts (ARCHMAP_GALLERY). */
export function Gallery() {
  const [density, setDensity] = useState<Density>("comfortable");
  const [dir, setDir] = useState("lr");
  const [tab, setTab] = useState("ledger");
  const [dialog, setDialog] = useState<"help" | "destructive" | null>(null);
  const notify = useToast();

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-24 pt-8" data-density={density}>
      <p className="am-eyebrow">Internal</p>
      <h1 className="font-display text-4xl">Component gallery</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-muted">
        Every primitive in every state. This route exists only in builds made with ARCHMAP_GALLERY=1
        and is disallowed in robots.
      </p>
      <div className="mt-4">
        <Segmented
          label="Density"
          value={density}
          onChange={(d) => setDensity(d as Density)}
          options={[
            { id: "comfortable", label: "Comfortable" },
            { id: "compact", label: "Compact" },
          ]}
        />
      </div>

      <Section
        id="button"
        title="Button"
        contract="Native button. Labels start with a verb. Disabled and busy are real attributes, not classes."
      >
        <Labelled name="default">
          <button type="button" className="am-btn">
            Export SVG
          </button>
        </Labelled>
        <Labelled name="primary">
          <button type="button" className="am-btn am-btn-primary">
            Analyze repository
          </button>
        </Labelled>
        <Labelled name="quiet">
          <button type="button" className="am-btn am-btn-quiet">
            Clear selection
          </button>
        </Labelled>
        <Labelled name="danger">
          <button type="button" className="am-btn am-btn-danger">
            <Trash2 size={16} aria-hidden="true" />
            Delete analysis
          </button>
        </Labelled>
        <Labelled name="pressed">
          <button type="button" className="am-btn" aria-pressed="true">
            Type-only edges
          </button>
        </Labelled>
        <Labelled name="disabled">
          <button type="button" className="am-btn" disabled>
            Export SVG
          </button>
        </Labelled>
        <Labelled name="busy">
          <button type="button" className="am-btn am-btn-primary" aria-busy="true">
            <Spinner />
            Analyzing
          </button>
        </Labelled>
        <Labelled name="icon only, with name and tooltip">
          <Tooltip label="Search modules (/)">
            <button type="button" className="am-btn size-10 !px-0" aria-label="Search modules">
              <Search size={18} aria-hidden="true" />
            </button>
          </Tooltip>
        </Labelled>
      </Section>

      <Section
        id="field"
        title="Text field"
        contract="Visible label, control boundary at 3:1, error text linked with aria-describedby."
      >
        <Labelled name="default">
          <label className="flex w-64 flex-col gap-1 text-[13px] font-medium">
            Repository URL
            <input className="am-field" placeholder="https://github.com/owner/repo" />
          </label>
        </Labelled>
        <Labelled name="error">
          <div className="flex w-64 flex-col gap-1 text-[13px] font-medium">
            <label htmlFor="g-err">Repository URL</label>
            <input
              id="g-err"
              className="am-field"
              defaultValue="not a url"
              aria-invalid="true"
              aria-describedby="g-err-msg"
            />
            <p id="g-err-msg" className="font-normal text-danger">
              Enter a GitHub repository URL such as https://github.com/owner/repo.
            </p>
          </div>
        </Labelled>
        <Labelled name="disabled">
          <label className="flex w-64 flex-col gap-1 text-[13px] font-medium">
            Branch
            <input className="am-field" value="main" disabled readOnly />
          </label>
        </Labelled>
      </Section>

      <Section
        id="segmented"
        title="Segmented control"
        contract="Radio group. One tab stop, arrow keys move and select, selected option shows a check mark as well as a fill."
      >
        <Labelled name="two options">
          <Segmented
            label="Direction"
            value={dir}
            onChange={setDir}
            options={[
              { id: "lr", label: "Left to right" },
              { id: "tb", label: "Top to bottom" },
            ]}
          />
        </Labelled>
        <Labelled name="three options">
          <Segmented
            label="Group by"
            value="folder"
            onChange={() => {}}
            options={[
              { id: "folder", label: "Folder" },
              { id: "package", label: "Package" },
              { id: "none", label: "None" },
            ]}
          />
        </Labelled>
      </Section>

      <Section
        id="tabs"
        title="Tabs"
        contract="Roving tabindex, Left and Right, Home and End, automatic activation, panel labelled by its tab."
      >
        <div className="w-full max-w-md">
          <Tabs
            idPrefix="gal"
            label="View"
            active={tab}
            onChange={setTab}
            tabs={[
              { id: "ledger", label: "Ledger" },
              { id: "graph", label: "Graph" },
              { id: "cycles", label: "Cycles" },
            ]}
          />
          <div {...tabPanelProps("gal", tab)} className="mt-3 text-[14px]">
            Panel for {tab}.
          </div>
        </div>
      </Section>

      <Section
        id="badge"
        title="Status pill and finding tag"
        contract="Text is always present. Colour is supplementary."
      >
        {(["neutral", "info", "success", "warning", "danger", "accent"] as const).map((t) => (
          <Labelled key={t} name={t}>
            <Badge tone={t}>{t === "danger" ? "Runtime cycle" : `Status ${t}`}</Badge>
          </Labelled>
        ))}
        <Labelled name="shortcut chip">
          <span className="text-[14px]">
            Search with <Kbd>/</Kbd>
          </span>
        </Labelled>
      </Section>

      <Section
        id="callout"
        title="Callout"
        contract="role=note by default, role=alert only when urgent. Says what happened and offers one recovery."
      >
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Callout title="Type-only imports are drawn dashed">
            They are erased at compile time and never form a runtime cycle.
          </Callout>
          <Callout tone="warning" title="Large graph">
            File-level drawing is capped. Use the ledger to read every row.
          </Callout>
          <Callout tone="danger" title="Analysis failed">
            The repository exceeded the file limit. Narrow the scope with an exclude glob.
          </Callout>
        </div>
      </Section>

      <Section
        id="state"
        title="Empty and error state"
        contract="Says what is missing and what to do next."
      >
        <StateCard
          title="No cycles found"
          actions={
            <button type="button" className="am-btn">
              Show all modules
            </button>
          }
        >
          The graph has no circular imports.
        </StateCard>
        <StateCard
          tone="danger"
          role="alert"
          title="Analysis could not finish"
          actions={
            <button type="button" className="am-btn am-btn-primary">
              Try again
            </button>
          }
        >
          The service stopped before the run completed.
        </StateCard>
      </Section>

      <Section
        id="loading"
        title="Skeleton, loader, inline busy"
        contract="None under about 100 ms, inline spinner to about 1 s, skeleton beyond."
      >
        <Labelled name="spinner">
          <span role="status" className="inline-flex items-center gap-2 text-[14px]">
            <Spinner /> Loading analysis
          </span>
        </Labelled>
        <Labelled name="skeleton">
          <div className="flex w-64 flex-col gap-2" aria-busy="true">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-32" />
          </div>
        </Labelled>
      </Section>

      <Section
        id="breadcrumb"
        title="Breadcrumbs"
        contract="Landmark with a label; the last item is aria-current=page."
      >
        <Breadcrumbs
          items={[
            { href: "/", label: "Home" },
            { href: "/demo", label: "Demo" },
            { label: "Files" },
          ]}
        />
      </Section>

      <Section
        id="feedback"
        title="Dialog, toast, copy"
        contract="Dialog traps focus, closes on Escape and returns focus. Toasts are polite live regions, errors are alerts."
      >
        <button type="button" className="am-btn" onClick={() => setDialog("help")}>
          Open help dialog
        </button>
        <button
          type="button"
          className="am-btn am-btn-danger"
          onClick={() => setDialog("destructive")}
        >
          Open destructive dialog
        </button>
        <button type="button" className="am-btn" onClick={() => notify("Exported archmap.svg")}>
          Show success toast
        </button>
        <button
          type="button"
          className="am-btn"
          onClick={() => notify("Export failed: the graph is empty", "error")}
        >
          Show error toast
        </button>
        <CopyButton text="pnpm archmap analyze ." label="Copy command" />
      </Section>

      {dialog === "help" && (
        <Dialog
          title="Keyboard shortcuts"
          onClose={() => setDialog(null)}
          footer={
            <button type="button" className="am-btn am-btn-primary" onClick={() => setDialog(null)}>
              Close
            </button>
          }
        >
          <p>
            Press <Kbd>/</Kbd> to search and <Kbd>Esc</Kbd> to clear.
          </p>
        </Dialog>
      )}
      {dialog === "destructive" && (
        <Dialog
          title="Delete this analysis?"
          onClose={() => setDialog(null)}
          footer={
            <>
              <button type="button" className="am-btn" onClick={() => setDialog(null)}>
                Keep analysis
              </button>
              <button
                type="button"
                className="am-btn am-btn-danger"
                onClick={() => setDialog(null)}
              >
                Delete analysis
              </button>
            </>
          }
        >
          <p>The analysis and its share link are removed. This cannot be undone.</p>
        </Dialog>
      )}
    </main>
  );
}
