import { getField } from "./ast.ts";
import { renderFieldValue } from "./fieldValues.ts";
import type { DuplicateRule, MergeStrategy } from "./optionUtils.ts";
import type { EntryNode } from "./parsers/bibtexParser.ts";
import { parseNameList } from "./parsers/nameFieldParser.ts";
import type { KeyReplacement, Warning } from "./types.ts";
import { alphaNum } from "./utils.ts";

export function checkForDuplicates(
	entries: EntryNode[],
	duplicateRules?: DuplicateRule[],
	merge?: MergeStrategy,
): {
	entries: Set<EntryNode>;
	warnings: Warning[];
	keyReplacements: KeyReplacement[];
} {
	const rules = new Map<DuplicateRule, boolean>();

	if (duplicateRules) {
		for (const rule of duplicateRules) {
			rules.set(rule, !!merge);
		}
	}

	if (!rules.has("key")) {
		// always check key uniqueness
		rules.set("key", false);
	}

	const mergeTargets = new Map<EntryNode, EntryNode[]>();
	const originalKeys = merge
		? entries.map((entry) => entry.originalKey ?? entry.key)
		: [];
	// Warnings to be output at the end
	const warnings: Warning[] = [];

	// Set of entry keys, used to check for duplicate key warnings
	const keys = new Map<string, EntryNode>();
	const dois = new Map<string, EntryNode>();
	const citations = new Map<string, EntryNode>();
	const abstracts = new Map<string, EntryNode>();

	for (const entry of entries) {
		for (const [rule, doMerge] of rules) {
			let duplicateOf: EntryNode | undefined;
			let warning: string | undefined;

			switch (rule) {
				case "key": {
					if (!entry.key) continue;
					// Bibtex keys are case insensitive
					// https://web.archive.org/web/20210422110817/https://maverick.inria.fr/~Xavier.Decoret/resources/xdkbibtex/bibtex_summary.html
					const keyLC = entry.key.toLocaleLowerCase();
					duplicateOf = keys.get(keyLC);
					if (!duplicateOf) {
						keys.set(keyLC, entry);
					} else {
						warning = `The citation key ${entry.key} has already been used.`;
					}
					break;
				}

				case "doi": {
					const field = getField(entry, "doi");
					const doi = alphaNum(field ? renderFieldValue(field) : "");
					if (!doi) continue;
					duplicateOf = dois.get(doi);
					if (!duplicateOf) {
						dois.set(doi, entry);
					} else {
						warning = `Entry ${entry.key} has an identical DOI to entry ${duplicateOf.key}.`;
					}
					break;
				}

				case "citation": {
					const title = getField(entry, "title");
					const author = getField(entry, "author");
					const number = getField(entry, "number");
					const ttl = title ? renderFieldValue(title) : "";
					const aut = author ? renderFieldValue(author) : "";
					// Author/title can be identical for numbered reports https://github.com/FlamingTempura/bibtex-tidy/issues/364
					const num = number ? renderFieldValue(number) : "";
					if (!ttl || !aut) continue;
					const cit: string = [
						alphaNum(parseNameList(aut)[0]?.last ?? aut),
						alphaNum(ttl),
						alphaNum(num ?? "0"),
					].join(":");
					duplicateOf = citations.get(cit);
					if (!duplicateOf) {
						citations.set(cit, entry);
					} else {
						warning = `Entry ${entry.key} has similar content to entry ${duplicateOf.key}.`;
					}
					break;
				}

				case "abstract": {
					const field = getField(entry, "abstract");
					const abstract = alphaNum(field ? renderFieldValue(field) : "");
					const abs = abstract.slice(0, 100);
					if (!abs) continue;
					duplicateOf = abstracts.get(abs);
					if (!duplicateOf) {
						abstracts.set(abs, entry);
					} else {
						warning = `Entry ${entry.key} has a similar abstract to entry ${duplicateOf.key}.`;
					}
					break;
				}
				default:
					rule satisfies never;
			}

			if (duplicateOf && doMerge) {
				const targets = mergeTargets.get(entry) ?? [];
				targets.push(duplicateOf);
				mergeTargets.set(entry, targets);
				mergeEntries(merge, duplicateOf, entry);
			}
			if (warning) {
				warnings.push({
					code: "DUPLICATE_ENTRY",
					rule,
					message: `Duplicate ${doMerge ? "removed" : "detected"}. ${warning}`,
				});
			}
		}
	}

	return {
		entries: new Set(mergeTargets.keys()),
		warnings,
		keyReplacements: resolveKeyReplacements(
			entries,
			originalKeys,
			mergeTargets,
		),
	};
}

function resolveKeyReplacements(
	entries: EntryNode[],
	originalKeys: (string | undefined)[],
	mergeTargets: Map<EntryNode, EntryNode[]>,
): KeyReplacement[] {
	if (mergeTargets.size === 0) return [];

	const participants = new Set(mergeTargets.keys());
	for (const targets of mergeTargets.values()) {
		for (const target of targets) participants.add(target);
	}
	const removedKeys = new Set<string>();
	const retainedKeys = new Map<string, number>();
	const finalKeys = new Map<EntryNode, string | undefined>();
	const replacements = new Map<string, string | undefined>();

	// Each entry can only merge into an earlier one. Resolve chains using the
	// final keys, which may change during merging with the "last" strategy.
	for (const [index, entry] of entries.entries()) {
		const targets = mergeTargets.get(entry);
		const firstTarget = targets?.[0];
		const candidate = firstTarget ? finalKeys.get(firstTarget) : entry.key;
		const key = targets?.some((target) => finalKeys.get(target) !== candidate)
			? undefined
			: candidate;
		finalKeys.set(entry, key);
		if (!targets && key) {
			retainedKeys.set(key, (retainedKeys.get(key) ?? 0) + 1);
		}

		const original = originalKeys[index];
		if (!original) continue;
		if (participants.has(entry)) removedKeys.add(original);
		const previous = replacements.get(original);
		replacements.set(
			original,
			replacements.has(original) && previous !== key ? undefined : key,
		);
	}

	return Array.from(removedKeys).flatMap((from) => {
		const to = replacements.get(from);
		return to && retainedKeys.get(to) === 1 && !retainedKeys.has(from)
			? [{ from, to }]
			: [];
	});
}

function mergeEntries(
	merge: MergeStrategy | undefined,
	duplicateOf: EntryNode,
	entry: EntryNode,
): void {
	if (!merge) return;
	switch (merge) {
		case "last":
			duplicateOf.key = entry.key;
			duplicateOf.fields = entry.fields;
			break;

		case "combine":
		case "overwrite":
			for (const field of entry.fields) {
				const existing = duplicateOf.fields.find(
					(f) => f.name.toLocaleLowerCase() === field.name.toLocaleLowerCase(),
				);
				if (!existing) {
					duplicateOf.fields.push(field);
				} else if (merge === "overwrite") {
					existing.value = field.value;
				}
			}
			break;
		// TODO: case 'keep-both'
		case "first":
			return;
		default:
			merge satisfies never;
	}
}
