import type { AstContext } from "../ast.ts";
import type { BlockNode, LatexNode } from "../parsers/latexParser.ts";

type ArgumentRole = "url" | "verbatim";

export function createUrlMacroArgumentClassifier(names: string[] = []) {
	const commands = new Set(
		names.map((name) => name.trim().replace(/^\\/, "")).filter(Boolean),
	);
	if (commands.size === 0) return undefined;

	const detached = new WeakMap<BlockNode, Map<LatexNode, ArgumentRole>>();
	return (node: LatexNode, ctx: AstContext): ArgumentRole | undefined => {
		const parent = ctx.path.at(-1);
		if (parent?.type === "latexCommand" && commands.has(parent.command)) {
			return parent.args.find((arg) => arg.kind === "curly") === node
				? "url"
				: "verbatim";
		}

		if (parent?.type === "latexBlock") {
			let argumentsByNode = detached.get(parent);
			if (!argumentsByNode) {
				argumentsByNode = detachedArguments(parent, commands);
				detached.set(parent, argumentsByNode);
			}
			return argumentsByNode.get(node);
		}

		return undefined;
	};
}

function detachedArguments(
	block: BlockNode,
	commands: Set<string>,
): Map<LatexNode, ArgumentRole> {
	const roles = new Map<LatexNode, ArgumentRole>();
	for (const [index, command] of block.children.entries()) {
		if (command.type !== "latexCommand" || !commands.has(command.command)) {
			continue;
		}

		let required = command.args.filter((arg) => arg.kind === "curly").length;
		const arity = command.command === "href" ? 2 : 1;
		const argumentsOfCommand: [LatexNode, ArgumentRole][] = [];
		let optionalDepth = 0;

		// Whitespace can leave the remaining arguments as siblings of the command.
		for (
			let i = index + 1;
			i < block.children.length && required < arity;
			i++
		) {
			const sibling = block.children[i];
			if (!sibling) break;

			if (sibling.type === "latexText") {
				const depth = argumentGap(sibling.text, optionalDepth, required === 0);
				if (depth === undefined) break;
				optionalDepth = depth;
			} else if (optionalDepth === 0) {
				if (sibling.type !== "latexBlock" || sibling.kind !== "curly") break;
				argumentsOfCommand.push([sibling, required === 0 ? "url" : "verbatim"]);
				required++;
				continue;
			}

			argumentsOfCommand.push([sibling, "verbatim"]);
		}

		if (required > 0) {
			for (const [argument, role] of argumentsOfCommand) {
				roles.set(argument, role);
			}
		}
	}

	return roles;
}

function argumentGap(
	text: string,
	depth: number,
	allowOptions: boolean,
): number | undefined {
	for (const char of text) {
		if (char === "[" && (allowOptions || depth > 0)) {
			depth++;
		} else if (depth > 0) {
			if (char === "]") depth--;
		} else if (/\S/.test(char)) {
			return undefined;
		}
	}
	return depth;
}
