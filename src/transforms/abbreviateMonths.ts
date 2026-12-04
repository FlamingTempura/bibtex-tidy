import { type AstContext, closestAncestor, walkAst } from "../ast.ts";
import { LiteralNode, type ValueNode } from "../parsers/bibtexParser.ts";
import type { Transform } from "../types.ts";
import { renderValueNode } from "../valueNodes.ts";

/**
 * It’s generally recommended to store months in BibTeX files using the macros jan, feb,
 * and so on. Whether they’re recognised depends on the particular BibTeX style, but most
 * of them do support those macros. Biber also supports these macros.
 * - https://www.bibtex.com/f/month-field/
 * - https://texdoc.org/serve/biber.pdf/0
 */

export const monthAliases: Record<string, [string, ...string[]]> = {
	jan: ["1", "jan", "january"],
	feb: ["2", "feb", "february"],
	mar: ["3", "mar", "march"],
	apr: ["4", "apr", "april"],
	may: ["5", "may", "may"],
	jun: ["6", "jun", "june"],
	jul: ["7", "jul", "july"],
	aug: ["8", "aug", "august"],
	sep: ["9", "sep", "september"],
	oct: ["10", "oct", "october"],
	nov: ["11", "nov", "november"],
	dec: ["12", "dec", "december"],
};

export function createFormatMonthsTransform(numeric: boolean): Transform {
	const months = new Map<string, string>(
		Object.entries(monthAliases).flatMap(([abbr, aliases]) =>
			aliases.map((alias) => [alias, numeric ? aliases[0] : abbr]),
		),
	);
	const visit = (node: ValueNode, ctx: AstContext) => {
		const field = closestAncestor(ctx, "field");
		if (
			field?.name.toLowerCase() !== "month" ||
			(numeric && field.value.values.length !== 1)
		) {
			return [node];
		}
		const month = months.get(renderValueNode(node).toLowerCase());
		return [month ? new LiteralNode(month) : node];
	};
	return {
		name: "format-months",
		dependencies: numeric ? ["enclose-braces", "prefer-curly"] : undefined,
		apply: (ast) => ({
			ast: walkAst(ast, { literal: visit, braced: visit, quoted: visit }),
		}),
	};
}
