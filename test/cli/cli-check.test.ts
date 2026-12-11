import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { BIN_PATH, tmpfile } from "../support/cli.ts";

const formatted = "@article{a,\n  title         = {A}\n}\n";
const unformatted = "@article{a,title={A}}";

test("--check accepts an already formatted file", async () => {
	const path = await tmpfile(formatted);
	const result = spawnSync(process.execPath, [BIN_PATH, "--check", path], {
		encoding: "utf8",
	});
	expect(result.status).toBe(0);
	expect(result.stdout).toBe("");
	expect(await readFile(path, "utf8")).toBe(formatted);
});

test("--check reports every unformatted file without writing files", async () => {
	const good = await tmpfile(formatted);
	const first = await tmpfile(unformatted);
	const second = await tmpfile(unformatted);
	const result = spawnSync(
		process.execPath,
		[BIN_PATH, good, first, second, "--check"],
		{ encoding: "utf8" },
	);
	expect(result.status).toBe(1);
	expect(result.stdout).toBe("");
	expect(result.stderr).toContain(`${first}: needs formatting`);
	expect(result.stderr).toContain(`${second}: needs formatting`);
	expect(result.stderr).not.toContain(good);
	expect(await readFile(good, "utf8")).toBe(formatted);
	for (const path of [first, second]) {
		expect(await readFile(path, "utf8")).toBe(unformatted);
		await expect(readFile(`${path}.original`, "utf8")).rejects.toHaveProperty(
			"code",
			"ENOENT",
		);
	}
});

test("--check evaluates stdin without printing formatted content", () => {
	for (const [input, status] of [
		[formatted, 0],
		[unformatted, 1],
	] as const) {
		const result = spawnSync(
			process.execPath,
			[BIN_PATH, "--check", "--quiet"],
			{
				encoding: "utf8",
				input,
			},
		);
		expect(result.status).toBe(status);
		expect(result.stdout).toBe("");
		expect(result.stderr).toBe("");
	}
});

test.each(["--modify", "--backup", "--output"])(
	"--check rejects a conflicting %s option without writing files",
	async (option) => {
		const path = await tmpfile(unformatted);
		const output = `${path}.out`;
		const conflicting = option === "--output" ? [option, output] : [option];
		const result = spawnSync(
			process.execPath,
			[BIN_PATH, path, "--check", ...conflicting],
			{ encoding: "utf8" },
		);
		expect(result.status).toBe(1);
		expect(result.stderr).toContain("--check cannot be combined");
		expect(await readFile(path, "utf8")).toBe(unformatted);
		for (const unexpected of [output, `${path}.original`]) {
			await expect(readFile(unexpected, "utf8")).rejects.toHaveProperty(
				"code",
				"ENOENT",
			);
		}
	},
);

test.each(["--output", "--output=", "-o"])(
	"--check rejects an explicit %s without a destination",
	(option) => {
		const result = spawnSync(process.execPath, [BIN_PATH, "--check", option], {
			encoding: "utf8",
			input: formatted,
		});
		expect(result.status).toBe(1);
		expect(result.stderr).toContain("--check cannot be combined");
	},
);
