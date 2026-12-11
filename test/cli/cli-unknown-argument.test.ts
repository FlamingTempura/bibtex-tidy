import { runCli } from "../support/cli.ts";

test("CLI should warn if an unknown argument is provided", async () => {
	const proc = runCli(["--foobar"], { encoding: "utf8" });
	expect(proc.status).toBe(1);
	expect(proc.stderr).toMatch(/Unknown option: --foobar/);
});
