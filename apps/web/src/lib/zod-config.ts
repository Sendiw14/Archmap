import { z } from "zod";

/**
 * zod 4 probes `new Function("")` to decide whether to compile parsers. Our CSP has no `unsafe-eval`, so the
 * probe is blocked and Firefox logs a CSP violation on every page that parses. Turning the compiler off
 * skips the probe (G-XB-03). Parsing is unchanged; it is only the non-compiled path.
 */
z.config({ jitless: true });
