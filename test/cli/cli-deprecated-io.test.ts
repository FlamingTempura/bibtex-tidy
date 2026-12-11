// When passing "-" as a filename on the command line the output should also go to stdout.
// Expected behaviour: the following command should output the formatted file to stdout.
//
// $ cat mybib.bib | bibtex-tidy --quiet -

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

test('CLI should accept stdin with "-" and show deprecated warning', () => {
	const proc = runCli(["-"], { input, encoding: "utf8" });
	expect(proc.stderr).toMatch(
		/Interpreting "-" as stdin. NOTICE: as of v1.10.0 "-" can be omitted and will be invalid in v2. Stdin is read when no input file is specified./,
	);
	expect(proc.stdout).toBe(output);
});

test('CLI should not accept input files when specifying "-"', () => {
	const proc = runCli(["-", "foo"], { input, encoding: "utf8" });
	expect(proc.stderr).toMatch(/Input files cannot be specified with "-"/);
});

test("CLI should modify input file by default (deprecated, will not modify in v2)", async () => {
	const path = await tmpfile(input);
	const proc = runCli([path], {
		encoding: "utf8",
		stdio: ["inherit", "pipe", "pipe"],
	});
	expect(proc.stdout).toMatch(/Tidying.../);
	expect(proc.stderr).toMatch(
		/NOTICE: In v2 you will need to specify --modify/,
	);
	expect(await readFile(path, "utf8")).toBe(output);
});

test("CLI should create backup in deprecated modify-by-default mode", async () => {
	const path = await tmpfile(input);
	runCli([path], {
		encoding: "utf8",
		stdio: ["inherit", "pipe", "pipe"],
	});
	expect(await readFile(`${path}.original`, "utf8")).toBe(input);
});
