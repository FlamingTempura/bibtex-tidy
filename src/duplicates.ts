import { getField } from "./ast.ts";
import { renderFieldValue } from "./fieldValues.ts";
import { formatValue } from "./format.ts";
import type { DuplicateRule, MergeStrategy } from "./optionUtils.ts";
import type { EntryNode } from "./parsers/bibtexParser.ts";
import { parseNameList } from "./parsers/nameFieldParser.ts";
import type { Warning } from "./types.ts";
import { alphaNum } from "./utils.ts";

export function checkForDuplicates(
	entries: EntryNode[],
	duplicateRules?: DuplicateRule[],
	merge?: MergeStrategy,
): { entries: Set<EntryNode>; warnings: Warning[] } {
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

	const duplicateEntries = new Set<EntryNode>();
	// Warnings to be output at the end
	const warnings: Warning[] = [];

	// Set of entry keys, used to check for duplicate key warnings
	const keys = new Map<string, EntryNode>();
	const dois = new Map<string, EntryNode>();
	const citations = new Map<string, EntryNode>();
	const abstracts = new Map<string, EntryNode>();
	const doiRecipients = new Map<EntryNode, EntryNode>();

	for (const entry of entries) {
		let recipient: EntryNode | null | undefined;
		let doiMatch: EntryNode | undefined;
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
					doiMatch = duplicateOf;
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
				duplicateEntries.add(entry);
				mergeEntries(merge, duplicateOf, entry);
				if (merge === "combine") {
					recipient =
						recipient === undefined || recipient === duplicateOf
							? duplicateOf
							: null;
				}
			}
			if (warning) {
				warnings.push({
					code: "DUPLICATE_ENTRY",
					rule,
					message: `Duplicate ${doMerge ? "removed" : "detected"}. ${warning}`,
				});
			}
		}

		// A merged entry can donate its DOI but remain in the duplicate index.
		// Forward later fields only for an exact DOI and a single merge target.
		if (!recipient) continue;
		const doi = getField(entry, "doi");
		if (!doi) continue;
		const previous = getField(recipient, "doi");
		if (!doiMatch && previous === doi) {
			doiRecipients.set(entry, recipient);
		} else if (doiMatch && previous) {
			const retained = doiRecipients.get(doiMatch);
			if (retained && formatValue(previous) === formatValue(doi)) {
				mergeEntries(merge, retained, entry);
			}
		}
	}

	return { entries: duplicateEntries, warnings };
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
