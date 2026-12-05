import { describe, expect, it, vi } from "vitest";
import { releaseNeeded } from "./check-release.mjs";

const pkg = {
	name: "bibtex-tidy",
	version: "1.15.1",
	repository: "FlamingTempura/bibtex-tidy",
	token: "test-token",
};

function response(status, data) {
	return { status, json: async () => data };
}

describe("release eligibility", () => {
	it("skips an already published version without consulting tags", async () => {
		const fetcher = vi.fn().mockResolvedValue(response(200, pkg));
		expect(await releaseNeeded({ ...pkg, fetcher })).toBe(false);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it("skips a tagged version awaiting npm approval", async () => {
		const fetcher = vi.fn()
			.mockResolvedValueOnce(response(404))
			.mockResolvedValueOnce(response(200));
		expect(await releaseNeeded({ ...pkg, fetcher })).toBe(false);
	});

	it("releases only when both version and tag are missing", async () => {
		const fetcher = vi.fn().mockResolvedValue(response(404));
		expect(await releaseNeeded({ ...pkg, fetcher })).toBe(true);
	});

	it.each([401, 403, 429, 500, 503])("fails closed on registry HTTP %i", async (status) => {
		const fetcher = vi.fn().mockResolvedValue(response(status));
		await expect(releaseNeeded({ ...pkg, fetcher })).rejects.toThrow("npm registry");
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it("fails closed on GitHub errors", async () => {
		const fetcher = vi.fn()
			.mockResolvedValueOnce(response(404))
			.mockResolvedValueOnce(response(403));
		await expect(releaseNeeded({ ...pkg, fetcher })).rejects.toThrow("GitHub");
	});

	it("rejects unexpected registry data", async () => {
		const fetcher = vi.fn().mockResolvedValue(response(200, { ...pkg, version: "1.0.0" }));
		await expect(releaseNeeded({ ...pkg, fetcher })).rejects.toThrow("Unexpected");
	});

	it("propagates network failures", async () => {
		const fetcher = vi.fn().mockRejectedValue(new Error("network unavailable"));
		await expect(releaseNeeded({ ...pkg, fetcher })).rejects.toThrow("network unavailable");
	});
});
