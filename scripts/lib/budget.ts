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
    const b = budgets !== undefined && Object.hasOwn(budgets, k) ? budgets[k]! : undefined;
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
