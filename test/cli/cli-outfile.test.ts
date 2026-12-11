import { readFile } from "node:fs/promises";
import { runCli, tmpfile } from "../support/cli.ts";

const input = `@article{a,
    number={1},
    title={A}
}`;

const output = `@article{a,
  number        = {1},
  title         = {A}
}
`;

test("CLI should output to specified file", async () => {
	const infile = await tmpfile(input);
	const outfile = await tmpfile("");
	runCli([infile, "--output", outfile], { encoding: "utf8" });
	expect(await readFile(infile, "utf8")).toBe(input);
	expect(await readFile(outfile, "utf8")).toBe(output);
});

test("CLI should output to specified file (from stdin)", async () => {
	const outfile = await tmpfile("");
	runCli(["--output", outfile], {
		input,
		encoding: "utf8",
	});
	expect(await readFile(outfile, "utf8")).toBe(output);
});

test("CLI should output unsupported escape warnings when writing to a file", async () => {
	const outfile = await tmpfile("");
	const proc = runCli(["--escape=new", "--output", outfile], {
		input: "@misc{q, author={↳}}",
		encoding: "utf8",
	});

	expect(await readFile(outfile, "utf8")).toBe(
		`@misc{q,\n  author        = {↳}\n}\n`,
	);
	expect(proc.stderr).toContain("UNSUPPORTED_ESCAPE:");
	expect(proc.stderr).toContain("Cannot escape character ↳ (U+21B3)");
});
