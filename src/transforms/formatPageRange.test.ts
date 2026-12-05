import { tidy } from "../index.ts";

describe.each([
	["{", "}"],
	['"', '"'],
])("page ranges enclosed in %s%s", (open, close) => {
	it.each([
		["1-2-3-4-5-6-7-8-9-10", "1--2--3--4--5--6--7--8--9--10"],
		["1 - 2 - 3, 40 - 50", "1--2--3, 40--50"],
		["123-456", "123--456"],
		["1--2, 3---4", "1--2, 3---4"],
		["A-B, 12-Appendix", "A-B, 12-Appendix"],
	])("formats %s and preserves other fields", (input, expected) => {
		const result = tidy(
			`@book{key, pages = ${open}${input}${close}, note = {1-2}}`,
			{ escape: false, curly: false },
		);

		expect(result.bibtex).toContain(
			`pages         = ${open}${expected}${close}`,
		);
		expect(result.bibtex).toContain("note          = {1-2}");
		expect(tidy(result.bibtex, { escape: false }).bibtex).toBe(result.bibtex);
	});
});
