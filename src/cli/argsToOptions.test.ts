import { argsToOptions } from "./argsToOptions.ts";

describe("argsToOptions", () => {
	it("limits drop all caps to fields with the field-list flag", () => {
		expect(
			argsToOptions(["--drop-all-caps-fields=title,journal", "refs.bib"]),
		).toEqual({
			inputFiles: ["refs.bib"],
			options: { dropAllCaps: ["title", "journal"] },
			unknownArgs: [],
		});
		expect(argsToOptions(["refs.bib", "--drop-all-caps", "extra.bib"])).toEqual(
			{
				inputFiles: ["refs.bib", "extra.bib"],
				options: { dropAllCaps: true },
				unknownArgs: [],
			},
		);
	});

	it("parses v2 as a boolean flag", () => {
		expect(argsToOptions(["--v2"]).options).toEqual({ v2: true });
	});

	it("parses a citation key template as a string", () => {
		expect(argsToOptions(["--generate-keys=[auth][year]"]).options).toEqual({
			generateKeys: "[auth][year]",
		});
		expect(argsToOptions(["--generate-keys"]).options).toEqual({
			generateKeys: true,
		});
	});

	it("parses CLI arguments to bibtex options", () => {
		expect(
			argsToOptions([
				"foo.bib",
				"something.txt",
				"--no-wrap",
				"--space",
				"3",
				"foo",
				"--align=10,11",
			]),
		).toEqual({
			inputFiles: ["foo.bib", "something.txt"],
			options: { wrap: false, space: 3, align: 10 },
			unknownArgs: [],
		});

		expect(
			argsToOptions([
				"--no-wrap",
				"--space",
				"3",
				"foo",
				"--moo",
				"--align=10,11",
				"foo.bib",
				"something.txt",
			]),
		).toEqual({
			inputFiles: ["foo.bib", "something.txt"],
			options: { wrap: false, space: 3, align: 10 },
			unknownArgs: ["--moo"],
		});

		expect(argsToOptions(["/some/path/to/a/file", "-mo", "foo"])).toEqual({
			inputFiles: ["/some/path/to/a/file"],
			options: { outputPath: "foo", modify: true },
			unknownArgs: [],
		});

		expect(
			argsToOptions(["/some/path/to/a/file", "-m", "--output", "foo"]),
		).toEqual({
			inputFiles: ["/some/path/to/a/file"],
			options: { outputPath: "foo", modify: true },
			unknownArgs: [],
		});

		expect(argsToOptions(["-"])).toEqual({
			inputFiles: ["-"],
			options: {},
			unknownArgs: [],
		});

		expect(argsToOptions(["--no-align"])).toEqual({
			inputFiles: [],
			options: { align: false },
			unknownArgs: [],
		});

		expect(argsToOptions(["--escape=new"])).toEqual({
			inputFiles: [],
			options: { escape: "new" },
			unknownArgs: [],
		});

		expect(argsToOptions(["--unescape"])).toEqual({
			inputFiles: [],
			options: { unescape: true },
			unknownArgs: [],
		});
	});

	it("keeps an explicit stdin marker after a flag", () => {
		expect(argsToOptions(["--curly", "-"], true)).toEqual({
			inputFiles: ["-"],
			options: { curly: true },
			unknownArgs: [],
		});
	});

	it("keeps a path after an inline option following a separated value", () => {
		expect(
			argsToOptions(["--space", "3", "--output=out.bib", "in.bib"], true),
		).toEqual({
			inputFiles: ["in.bib"],
			options: { space: 3, outputPath: "out.bib" },
			unknownArgs: [],
		});
	});

	it("interprets duplicates CLI forms correctly (#456)", () => {
		expect(argsToOptions(["--duplicates=doi"])).toEqual({
			inputFiles: [],
			options: { duplicates: ["doi"] },
			unknownArgs: [],
		});

		expect(argsToOptions(["--duplicates=doi,key"])).toEqual({
			inputFiles: [],
			options: { duplicates: ["doi", "key"] },
			unknownArgs: [],
		});

		expect(argsToOptions(["--duplicates"])).toEqual({
			inputFiles: [],
			options: { duplicates: true },
			unknownArgs: [],
		});
	});
});
