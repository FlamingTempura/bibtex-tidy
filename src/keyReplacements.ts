import type { KeyReplacement } from "./types.ts";

export function formatKeyReplacements(
	replacements: readonly KeyReplacement[],
): string {
	return replacements.map(({ from, to }) => `${from} ${to}\n`).join("");
}
