import { describe, expect, it } from "vitest";
import { DEFAULT_LIMITS } from "@archmap/contracts";
import { loadConfig } from "./config.ts";

const prod = {
  ARCHMAP_MODE: "production",
  DATABASE_URL: "postgres://user:db-password-value@db/archmap",
  REDIS_URL: "redis://cache:6379",
  S3_BUCKET: "archmap",
  CLIENT_KEY_SECRET: "x".repeat(40),
};

describe("loadConfig", () => {
  it("memory mode needs no infrastructure and uses fixtures", () => {
    const c = loadConfig({ ARCHMAP_MODE: "memory" });
    expect(c.source).toBe("fixtures");
    expect(c.secureCookies).toBe(false);
    expect(c.trustProxy).toBe(false);
    expect(c.limits).toEqual(DEFAULT_LIMITS);
  });

  it("production requires the stores and a long client key secret, naming variables only", () => {
    expect(() => loadConfig({ ARCHMAP_MODE: "production" })).toThrow(
      /DATABASE_URL, REDIS_URL, S3_BUCKET, CLIENT_KEY_SECRET/,
    );
    expect(() => loadConfig({ ...prod, CLIENT_KEY_SECRET: "short-secret-value" })).toThrow(
      /CLIENT_KEY_SECRET \(>= 32 chars\)/,
    );
    try {
      loadConfig({ ...prod, CLIENT_KEY_SECRET: "short-secret-value" });
    } catch (err) {
      expect((err as Error).message).not.toContain("short-secret-value");
    }
  });

  it("production defaults to github source and secure cookies", () => {
    const c = loadConfig(prod);
    expect(c.source).toBe("github");
    expect(c.secureCookies).toBe(true);
    expect(loadConfig({ ...prod, SECURE_COOKIES: "false" }).secureCookies).toBe(false);
  });

  it("rejects a bad port or enum without echoing the value", () => {
    expect(() => loadConfig({ ARCHMAP_MODE: "memory", PORT: "99999" })).toThrow(
      "Invalid configuration: PORT",
    );
    expect(() => loadConfig({ ARCHMAP_MODE: "memory", LOG_LEVEL: "loud-value" })).toThrow(
      /LOG_LEVEL$/,
    );
  });

  it("parses TRUST_PROXY as boolean, hop count or address list", () => {
    const t = (v?: string) => loadConfig({ ARCHMAP_MODE: "memory", TRUST_PROXY: v }).trustProxy;
    expect(t()).toBe(false);
    expect(t("false")).toBe(false);
    expect(t("true")).toBe(true);
    expect(t("2")).toBe(2);
    expect(t("10.0.0.0/8")).toBe("10.0.0.0/8");
  });

  it("splits WEB_ORIGINS and drops empty entries", () => {
    const c = loadConfig({
      ARCHMAP_MODE: "memory",
      WEB_ORIGINS: "https://a.example, https://b.example,,",
    });
    expect(c.allowedOrigins).toEqual(["https://a.example", "https://b.example"]);
  });

  it("limit overrides must be positive integers and name the variable", () => {
    const key = Object.keys(DEFAULT_LIMITS)[0]!;
    const name = `ARCHMAP_LIMIT_${key.replace(/[A-Z]/g, (ch) => `_${ch}`).toUpperCase()}`;
    expect(
      loadConfig({ ARCHMAP_MODE: "memory", [name]: "7" }).limits[
        key as keyof typeof DEFAULT_LIMITS
      ],
    ).toBe(7);
    for (const bad of ["0", "-1", "1.5", "abc"])
      expect(() => loadConfig({ ARCHMAP_MODE: "memory", [name]: bad })).toThrow(name);
  });
});
