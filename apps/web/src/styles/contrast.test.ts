import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Parses the real tokens from globals.css so the test cannot drift from the stylesheet.
 * Semantic tokens reference primitives with var(--ref-*); resolve() follows those chains.
 * Palette: ADR-0007 (supersedes spec 10.1). Rules: text >= 4.5:1, graphics and control boundaries >= 3:1,
 * on every surface. --color-line is decorative only and is deliberately not asserted as a boundary.
 */
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const designCss = readFileSync(
  new URL("../../../../docs/design/tokens.css", import.meta.url),
  "utf8",
);

const declarations = (source: string) =>
  new Map([...source.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]));
const props = declarations(css);

const resolve = (name: string, depth = 0): string => {
  const v = props.get(name);
  if (v === undefined || depth > 6) throw new Error(`token --${name} not found`);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(v);
  return ref ? resolve(ref[1]!, depth + 1) : v;
};
const token = (name: string): string => {
  const v = resolve(`color-${name}`);
  if (!/^#[0-9a-fA-F]{6}$/.test(v)) throw new Error(`--color-${name} is not a six-digit hex: ${v}`);
  return v;
};

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const SURFACES = ["bg", "surface", "elevated"];

describe("design token contrast (WCAG 2.2)", () => {
  it("ADR-0007 palette is in place and the old spec 10.1 blue is gone", () => {
    expect(token("bg").toLowerCase()).toBe("#fffdf8");
    expect(token("surface").toLowerCase()).toBe("#f8f4ea");
    expect(token("elevated").toLowerCase()).toBe("#efe9dc");
    expect(token("ink").toLowerCase()).toBe("#1c1a17");
    expect(token("muted").toLowerCase()).toBe("#5a5347");
    expect(token("primary").toLowerCase()).toBe("#1f3f8f");
    expect(token("line").toLowerCase()).toBe("#d9d3c7");
    expect(token("line-strong").toLowerCase()).toBe("#7a7364");
  });

  it("primitives match the design source docs/design/tokens.css", () => {
    const design = declarations(designCss);
    for (const [name, value] of design)
      if (name.startsWith("ref-") && /^#/.test(value))
        expect(props.get(name)?.toLowerCase(), name).toBe(value.toLowerCase());
  });

  it.each([
    "ink",
    "muted",
    "primary",
    "primary-hover",
    "accent",
    "danger",
    "warning",
    "success",
    "cycle",
    "cycle-runtime",
    "cycle-type",
    "hotspot",
    "node-unresolved",
  ])("text colour %s is >= 4.5:1 on every surface", (name) => {
    for (const s of SURFACES)
      expect(contrast(token(name), token(s)), `${name} on ${s}`).toBeGreaterThanOrEqual(4.5);
  });

  it("text on filled and tinted backgrounds is >= 4.5:1", () => {
    const pairs: [string, string][] = [
      ["on-primary", "primary"],
      ["on-primary", "primary-hover"],
      ["on-primary", "ink"], // node tag
      ["ink", "primary-soft"],
      ["primary", "primary-soft"],
      ["ink", "accent-soft"],
      ["muted", "accent-soft"],
      ["accent", "accent-soft"],
      ["danger", "danger-soft"],
      ["warning", "warning-soft"],
      ["success", "success-soft"],
      ["ink", "warning-soft"],
      ["ink", "match"],
      ["muted", "match"],
    ];
    for (const [fg, bg] of pairs)
      expect(contrast(token(fg), token(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it("control boundaries, focus ring, edges, markers and graph kinds are >= 3:1 on every surface", () => {
    for (const s of SURFACES)
      for (const name of [
        "control",
        "line-strong",
        "focus",
        "edge",
        "edge-active",
        "edge-importer",
        "edge-impact",
        "cycle-runtime",
        "cycle-type",
        "hotspot",
        "node-unresolved",
        "primary",
        "accent",
        "danger",
        "warning",
        "success",
      ])
        expect(contrast(token(name), token(s)), `${name} on ${s}`).toBeGreaterThanOrEqual(3);
    // a control boundary also has to be visible on a tinted selected state
    expect(contrast(token("line-strong"), token("primary-soft"))).toBeGreaterThanOrEqual(3);
  });

  it("the decorative line colour is documented as decorative: it is below 3:1 by design", () => {
    expect(contrast(token("line"), token("bg"))).toBeLessThan(3);
  });
});
