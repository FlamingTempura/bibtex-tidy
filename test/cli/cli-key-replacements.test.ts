import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { BIN_PATH, tmpfile } from "../support/cli.ts";

const input = "@article{a, doi={10.1/test}}\n@article{b, doi={10.1/test}}";

test("writes citation key replacements separately from standard output", async () => {
	const outfile = await tmpfile("");
	const result = spawnSync(
		process.execPath,
		[
			BIN_PATH,
			"--duplicates=doi",
			"--merge=first",
			"--save-key-replacements",
			outfile,
		],
		{ input, encoding: "utf8" },
	);
	expect(result.status).toBe(0);
	expect(result.stdout).toContain("@article{a,");
	expect(result.stdout).not.toContain("@article{b,");
	expect(result.stdout).not.toContain("b a");
	expect(await readFile(outfile, "utf8")).toBe("b a\n");
});

test("accepts the bibliography path after the replacement destination", async () => {
	const infile = await tmpfile(input);
	const outfile = await tmpfile("");
	const result = spawnSync(
		process.execPath,
		[
			BIN_PATH,
			"--v2",
			"--merge=last",
			"--save-key-replacements",
			outfile,
			infile,
		],
		{ input: "", encoding: "utf8" },
	);
	expect(result.status).toBe(0);
	expect(result.stdout).toContain("@article{b,");
	expect(await readFile(outfile, "utf8")).toBe("a b\n");
	expect(await readFile(infile, "utf8")).toBe(input);
});

test("cannot overwrite the input bibliography with key replacements", async () => {
	const infile = await tmpfile(input);
	const result = spawnSync(
		process.execPath,
		[BIN_PATH, "--merge=first", "--save-key-replacements", infile, infile],
		{ input: "", encoding: "utf8" },
	);
	expect(result.status).toBe(1);
	expect(result.stderr).toContain("must use a separate file");
	expect(await readFile(infile, "utf8")).toBe(input);
});
