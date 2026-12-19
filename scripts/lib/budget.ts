/** Compare measured tokens with budgets. Rows: [label, measured, budget, status]. */
export function compareBudgets(
  plugin: string,
  measured: Record<string, number>,
  budgets: Record<string, number> | undefined,
): { rows: string[][]; failed: boolean } {
  const rows: string[][] = [];
  let failed = false;
  for (const k of Object.keys(measured).sort()) {
    const val = measured[k]!;
    const b = own(budgets, k);
    let status = "ok";
    if (b === undefined) {
      status = "FAIL (no budget)";
    } else if (val > b) {
      status = "FAIL (over budget)";
    }
    failed ||= status !== "ok";
    rows.push([`${plugin}/${k}`, String(val), b === undefined ? "-" : String(b), status]);
  }
  for (const k of Object.keys(budgets ?? {}).sort()) {
    if (!Object.hasOwn(measured, k)) {
      rows.push([`${plugin}/${k}`, "-", String(budgets![k]), "FAIL (stale budget: not measured)"]);
      failed = true;
    }
  }
  return { rows, failed };
}

export interface PluginBudget {
  always_on?: number;
  on_invoke?: Record<string, number>;
  files?: Record<string, number>;
}
export interface Budget {
  claude_version: string;
  plugins?: Record<string, PluginBudget>;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function checkNumberMap(v: unknown, path: string): void {
  if (v === undefined) {
    return;
  }
  if (!isObject(v)) {
    throw new Error(`${path} must be an object`);
  }
  for (const [c, n] of Object.entries(v)) {
    if (typeof n !== "number") {
      throw new Error(`${path}.${c} must be a number`);
    }
  }
}

/** Check the shape of a parsed budget file; throws an Error naming the first invalid field. */
export function validateBudget(raw: unknown): Budget {
  if (!isObject(raw)) {
    throw new Error("must be a JSON object");
  }
  if (typeof raw.claude_version !== "string" || raw.claude_version === "") {
    throw new Error("'claude_version' must be a non-empty string");
  }
  if (raw.plugins !== undefined) {
    if (!isObject(raw.plugins)) {
      throw new Error("'plugins' must be an object");
    }
    for (const [name, pb] of Object.entries(raw.plugins)) {
      if (!isObject(pb)) {
        throw new Error(`plugins.${name} must be an object`);
      }
      if (pb.always_on !== undefined && typeof pb.always_on !== "number") {
        throw new Error(`plugins.${name}.always_on must be a number`);
      }
      checkNumberMap(pb.files, `plugins.${name}.files`);
      checkNumberMap(pb.on_invoke, `plugins.${name}.on_invoke`);
    }
  }
  return raw as unknown as Budget;
}

/** `obj[key]` only if it is an own property. */
export function own<T>(obj: Record<string, T> | undefined, key: string): T | undefined {
  return obj !== undefined && Object.hasOwn(obj, key) ? obj[key] : undefined;
}
