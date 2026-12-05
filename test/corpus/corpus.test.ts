import { glob, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tidy } from "../../bibtex-tidy.js";

const CORPUS_DIR = import.meta.dirname;

function alphaNumOnly(str: string): string {
	return (
		str
			.replace(/\W/g, "")
			.toLowerCase()
			.match(/.{1,50}/g)
			?.join("\n") ?? ""
	);
}

const files = (await Array.fromAsync(glob("**/*.bib", { cwd: CORPUS_DIR })))
	.map((file) => join(CORPUS_DIR, file))
	.sort();

describe("corpus", () => {
	for (const file of files) {
		test(file, async () => {
			const input = await readFile(file, "utf8");

			const result = tidy(input, {
				escape: false,
				removeDuplicateFields: false,
			});

			expect(alphaNumOnly(result.bibtex)).toBe(alphaNumOnly(input));
		}, 30_000); // allow 30s for CI
	}
});
