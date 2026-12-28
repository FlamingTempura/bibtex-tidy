import { walkAst } from "../ast.ts";
import type { Transform } from "../types.ts";
import { coreSpecialCharactersReversible } from "../unicodeCore.ts";
import { renderValueNode, replaceValueNodeText } from "../valueNodes.ts";

// In LaTeX, \@ only adjusts spacing and prints nothing, so @ is never escaped.
// Earlier versions did write \@, so it is still converted back.
const atSignEscape: [string, string] = ["0040", "\\@"];

const coreUnescapeCharacters = [
	...coreSpecialCharactersReversible,
	atSignEscape,
]
	.map(([codepoint, escaped]) => ({
		character: String.fromCodePoint(Number.parseInt(codepoint, 16)),
		escaped,
	}))
	.sort((a, b) => b.escaped.length - a.escaped.length);

const coreQuotedUnescapeCharacters = coreUnescapeCharacters
	.filter(({ escaped }) => escaped.includes('"'))
	.map(({ character, escaped }) => ({ character, escaped: `{${escaped}}` }));

function unescapeCharacters(value: string, quoted = false): string {
	let result = value;

	if (quoted) {
		for (const { escaped, character } of coreQuotedUnescapeCharacters) {
			result = result.replaceAll(escaped, character);
		}
	}

	for (const { escaped, character } of coreUnescapeCharacters) {
		result = result.replaceAll(escaped, character);
	}

	return result;
}

export function createUnescapeCharactersTransform(): Transform {
	const visit = (node: Parameters<typeof replaceValueNodeText>[0]) => [
		replaceValueNodeText(
			node,
			unescapeCharacters(renderValueNode(node), node.type === "quoted"),
		),
	];
	return {
		name: "unescape-characters",
		apply: (ast) => ({ ast: walkAst(ast, { braced: visit, quoted: visit }) }),
	};
}
