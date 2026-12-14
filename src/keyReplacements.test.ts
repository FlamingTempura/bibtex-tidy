import { tidy } from "./index.ts";

const input = `@article{riemann1859, author={Riemann, Bernhard}, title={On Prime Numbers}, year={1859}}
@article{anzahlprim, author={Riemann, Bernhard}, title={On Prime Numbers}, year={1859}}
@article{primepaper, author={Riemann, Bernhard}, title={On Prime Numbers}, year={1859}}`;

test.each(["first", "combine", "overwrite"] as const)(
	"reports both discarded keys when merging with %s",
	(merge) => {
		const result = tidy(input, { duplicates: ["citation"], merge });
		expect(result.count).toBe(1);
		expect(result.keyReplacements).toEqual([
			{ from: "anzahlprim", to: "riemann1859" },
			{ from: "primepaper", to: "riemann1859" },
		]);
	},
);

test("uses the final output key when keeping the last duplicate", () => {
	const result = tidy(input, { duplicates: ["citation"], merge: "last" });
	expect(result.bibtex).toContain("@article{primepaper,");
	expect(result.keyReplacements).toEqual([
		{ from: "riemann1859", to: "primepaper" },
		{ from: "anzahlprim", to: "primepaper" },
	]);
});

test("uses input citation keys when generating new keys before merging", () => {
	const result = tidy(input, {
		duplicates: ["citation"],
		merge: "first",
		generateKeys: "[auth:lower][year][duplicateNumber]",
	});
	expect(result.bibtex).toContain("@article{riemann18591,");
	expect(result.keyReplacements).toEqual([
		{ from: "riemann1859", to: "riemann18591" },
		{ from: "anzahlprim", to: "riemann18591" },
		{ from: "primepaper", to: "riemann18591" },
	]);
});

test("follows merges through entries that were already removed", () => {
	const result = tidy(
		`@article{a, doi={a}}
@article{b, doi={a}, abstract={match}}
@article{c, abstract={match}}`,
		{
			duplicates: ["doi", "abstract"],
			merge: "first",
		},
	);
	expect(result.count).toBe(1);
	expect(result.keyReplacements).toEqual([
		{ from: "b", to: "a" },
		{ from: "c", to: "a" },
	]);
});

test("omits aliases with multiple retained targets, identical keys, and entries only checked for duplicates", () => {
	const ambiguous = tidy(
		`@article{a, doi={a}}
@article{b, abstract={match}}
@article{c, doi={a}, abstract={match}}`,
		{
			duplicates: ["doi", "abstract"],
			merge: "first",
		},
	);
	expect(ambiguous.count).toBe(2);
	expect(ambiguous.keyReplacements).toBeUndefined();
	expect(
		tidy("@article{a, doi={a}}\n@article{a, doi={a}}", {
			duplicates: ["doi"],
			merge: "first",
		}).keyReplacements,
	).toBeUndefined();
	expect(
		tidy(input, { duplicates: ["citation"] }).keyReplacements,
	).toBeUndefined();
});
