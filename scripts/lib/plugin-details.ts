export interface PluginDetails {
  /** Always-on token cost of the whole plugin. */
  alwaysOn: number;
  /** Component name -> on-invoke token cost. */
  components: Record<string, number>;
}

// `~459`, `~3.5k`, or `< 20` (shown for very small always-on values).
const VAL = String.raw`(?:~\d+(?:\.\d+)?k?|<\s*\d+)`;
const ALWAYS_ON_RE = new RegExp(String.raw`Always-on:\s+(${VAL})\s+tok`);
const ROW_RE = new RegExp(String.raw`^\s*(\S+)\s+(${VAL})\s+(${VAL})\s*$`);
const HEADER_RE = /^\s*component\s+always-on\s+on-invoke/;

/** Convert `~N`, `~N.Nk` or `< N` (read as N) to a number of tokens. Throws on anything else. */
export function toTokens(value: string): number {
  const m = /^(?:~|<\s*)(\d+(?:\.\d+)?)(k?)$/.exec(value.trim());
  if (!m) {
    throw new Error(`cannot convert token value ${JSON.stringify(value)}`);
  }
  const n = Number(m[1]);
  return m[2] === "k" ? Math.round(n * 1000) : Math.round(n);
}

/**
 * Parse the output of `claude plugin details <name>`.
 * Returns null when the expected sections are missing; throws on a
 * component table row that cannot be read.
 */
export function parsePluginDetails(output: string): PluginDetails | null {
  const always = ALWAYS_ON_RE.exec(output);
  if (!always) {
    return null;
  }
  const components: Record<string, number> = Object.create(null);
  let inTable = false;
  for (const line of output.split(/\r?\n/)) {
    if (HEADER_RE.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable) {
      continue;
    }
    if (line.trim() === "") {
      break;
    }
    const row = ROW_RE.exec(line);
    if (!row) {
      throw new Error(`unparseable line in component table: ${JSON.stringify(line)}`);
    }
    components[row[1]!] = toTokens(row[3]!);
  }
  if (Object.keys(components).length === 0) {
    return null;
  }
  return { alwaysOn: toTokens(always[1]!), components };
}
