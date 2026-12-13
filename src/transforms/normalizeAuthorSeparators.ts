import { type AstContext, closestAncestor, walkAst } from "../ast.ts";
import type { BracedNode, QuotedNode } from "../parsers/bibtexParser.ts";
import type { Transform } from "../types.ts";

export function createNormalizeAuthorSeparatorsTransform(): Transform {
	const visit = (node: BracedNode | QuotedNode, ctx: AstContext) => {
		if (closestAncestor(ctx, "field")?.name.toLowerCase() !== "author") {
			return [node];
		}

		const children = node.latexAst.children.map((child) => {
			if (child.type !== "latexText") return child;
			const text = child.text.replace(/(\s)and(?=\s)/gi, "$1and");
			return text === child.text ? child : child.with({ text });
		});
		return [node.with({ latexAst: node.latexAst.with({ children }) })];
	};

	return {
		name: "normalize-author-separators",
		apply: (ast) => ({ ast: walkAst(ast, { braced: visit, quoted: visit }) }),
	};
}
