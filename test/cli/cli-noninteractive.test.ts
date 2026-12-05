import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { BIN_PATH, tmpfile } from "../support/cli.ts";

const input = "@article{a, title={A}}";
const output = `@article{a,
  title         = {A}
}
`;

test("CLI accepts an input path after boolean options with stdin closed", async () => {
	const path = await tmpfile('@article{a, title="A"}\n@article{b, title="B"}');
	const proc = spawnSync(
		process.execPath,
		[BIN_PATH, "--no-backup", "--curly", "--blank-lines", path],
		{ encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
	);

	expect(proc.status).toBe(0);
	expect(await readFile(path, "utf8")).toBe(`@article{a,
  title         = {A}
}

@article{b,
  title         = {B}
}
`);
});

test.each(["--modify", "-m"])(
	"CLI %s modifies the named file when stdin is piped",
	async (flag) => {
		const path = await tmpfile(input);
		const proc = spawnSync(process.execPath, [BIN_PATH, flag, path], {
			encoding: "utf8",
			input: "@article{other, title={From stdin}}",
		});

		expect(proc.status).toBe(0);
		expect(await readFile(path, "utf8")).toBe(output);
	},
);

test("CLI --output still takes a destination when stdin supplies the input", async () => {
	const path = await tmpfile("");
	const proc = spawnSync(
		process.execPath,
		[BIN_PATH, "--quiet", "--output", path],
		{ encoding: "utf8", input },
	);

	expect(proc.status).toBe(0);
	expect(await readFile(path, "utf8")).toBe(output);
});
