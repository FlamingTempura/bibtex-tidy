import type { Options } from "./optionUtils.ts";
import { tidy } from "./tidy.ts";

describe("tidy", () => {
	it("combines later matches into the entry that received the DOI", () => {
		const input = [
			"@article{a, title={Paper}}",
			"@article{a, doi={10.0000/demo}}",
			"@article{b, doi={10.0000/demo}, journal={Example}}",
		].join("\n");

		for (const duplicates of [
			["key", "doi"],
			["doi", "key"],
		] as const) {
			const result = tidy(input, {
				duplicates: [...duplicates],
				merge: "combine",
			});
			expect(result.count).toBe(1);
			expect(result.bibtex).toContain("{Example}");
			expect(result.warnings).toHaveLength(2);
		}
	});

	it("does not forward fields from a different DOI or an ambiguous match", () => {
		const first = "@article{a, title={Paper}}";
		const options: Options = { duplicates: ["key", "doi"], merge: "combine" };
		for (const [left, right] of [
			["ab-c", "a-bc"],
			["id\\_123", "id\\_987"],
		]) {
			const other = tidy(
				[
					first,
					`@article{a, doi={10.0000/${left}}}`,
					`@article{b, doi={10.0000/${right}}, journal={Other}}`,
				].join("\n"),
				options,
			);
			expect(other.bibtex.split("@article{b,")[0]).not.toContain("{Other}");
		}

		const conflict = tidy(
			[
				first,
				"@article{a, doi={10.0000/ab-c}}",
				"@article{b, doi={10.0000/other}}",
				"@article{b, doi={10.0000/ab-c}, journal={Other}}",
			].join("\n"),
			options,
		);
		expect(conflict.bibtex.match(/\{Other\}/g)).toHaveLength(1);
	});

	it("uses the containing block type in missing-key warnings", () => {
		const result = tidy("@article{, title = {Missing key}}", {
			escape: false,
		});

		expect(result.warnings).toContainEqual({
			code: "MISSING_KEY",
			message: "article entry does not have a citation key.",
		});
	});

	it("can reuse escape templates for repeated characters", () => {
		const result = tidy("@misc{key, title = {éé}}", { escape: "new" });

		expect(result.bibtex).toContain("\\'{e}\\'{e}");
	});
});
