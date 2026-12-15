import { type AstContext, closestAncestor, walkAst } from "../ast.ts";
import type { ValueNode } from "../parsers/bibtexParser.ts";
import { parseLaTeX, stringifyLaTeX } from "../parsers/latexParser.ts";
import type { Transform } from "../types.ts";
import { renderValueNode, replaceValueNodeText } from "../valueNodes.ts";
import { createUrlMacroArgumentClassifier } from "./urlMacroArguments.ts";

export function createEncodeUrlsTransform(urlMacros: string[] = []): Transform {
	const classifyArgument = createUrlMacroArgumentClassifier(urlMacros);

	const visit = (node: ValueNode, ctx: AstContext) => {
		const encoded = classifyArgument ? ctx.next() : [node];
		if (
			encoded[0] === node &&
			closestAncestor(ctx, "field")?.name.toLocaleLowerCase() === "url"
		) {
			return [replaceValueNodeText(node, encodeUrl(renderValueNode(node)))];
		}

		return encoded;
	};

	return {
		name: "encode-urls",
		apply: (ast) => ({
			ast: walkAst(ast, {
				braced: visit,
				quoted: visit,
				latexCommand: (node, ctx) =>
					classifyArgument?.(node, ctx) === "verbatim" ? [node] : ctx.next(),
				latexBlock: (node, ctx) => {
					if (!closestAncestor(ctx, "field")) return ctx.next();
					const role = classifyArgument?.(node, ctx);
					if (role === "verbatim") return [node];
					if (role !== "url") return ctx.next();

					const url = stringifyLaTeX(node.with({ kind: "root" }));
					return [parseLaTeX(encodeUrl(url)).with({ kind: "curly" })];
				},
			}),
		}),
	};
}

function encodeUrl(url: string): string {
	return url.replace(/\\?_/g, "\\%5F");
}
