import { runCli } from "../support/cli.ts";

test("CLI version", async () => {
	const proc = runCli(["--version"], { encoding: "utf8" });
	expect(proc.stdout).toMatch(/^v\d+\.\d+.\d+\n$/);
});
