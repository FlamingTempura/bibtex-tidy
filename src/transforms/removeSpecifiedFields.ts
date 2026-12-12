import { walkAst } from "../ast.ts";
import { isNodeType } from "../parsers/bibtexParser.ts";
import type { Transform } from "../types.ts";

export function createRemoveSpecifiedFieldsTransform(
	omit: string[],
): Transform {
	const selectors = new Set(
		omit.map((selector) => selector.toLocaleLowerCase()),
	);
	return {
		name: "remove-specified-fields",
		apply: (ast) => ({
			ast: walkAst(ast, {
				block: (node) => {
					const entry = node.block;
					if (!isNodeType(entry, "entry")) return [node];

					const entryType = node.command.toLocaleLowerCase();
					const fields = entry.fields.filter((field) => {
						const name = field.name.toLocaleLowerCase();
						return (
							!selectors.has(name) && !selectors.has(`${name}[${entryType}]`)
						);
					});

					return fields.length === entry.fields.length
						? [node]
						: [node.with({ block: entry.with({ fields }) })];
				},
			}),
		}),
	};
}
