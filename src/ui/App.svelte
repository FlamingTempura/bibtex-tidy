<script lang="ts">
import { type BibTeXTidyResult, tidy } from "../index.ts";
import { normalizeOptions, type OptionsNormalized } from "../optionUtils.ts";
import { BibTeXSyntaxError } from "../parsers/bibtexParser.ts";
import { DEFAULT_BIBTEX } from "./defaultBibtex.ts";
import Editor from "./Editor.svelte";
import Sidebar from "./Sidebar.svelte";
import { getOptionsFromSearch } from "./urlOptions.ts";

// Unfortunatly when the UI was originally made public it had different
// defaults to the CLI/JS API. In future it might be good to make the UI
// consistent.
const optionDefaults = normalizeOptions({
	tab: true,
	align: 13,
	curly: true,
	numeric: true,
	escape: false,
	duplicates: ["key"],
	sortFields: true,
	removeDuplicateFields: false,
});

let running = false;
let bibtex: string = DEFAULT_BIBTEX;
let options: OptionsNormalized = getOptionsFromURL() ?? optionDefaults;

let status:
	| { status: "success"; result: BibTeXTidyResult }
	| { status: "error"; error: unknown }
	| undefined;
let error: BibTeXSyntaxError | undefined;

const updateBibtex = (next: string): void => {
	bibtex = next;
};

const syncOptionsToURL = (next: OptionsNormalized): void => {
	const optionsJSON = JSON.stringify(next);
	const params = new URLSearchParams([["opt", optionsJSON]]);
	window.history.pushState(next, "", `index.html?${params.toString()}`);
};

const updateOptions = (next: OptionsNormalized): void => {
	options = next;
	syncOptionsToURL(next);
};

async function handleTidy() {
	if (running) return;
	running = true;
	status = undefined;
	error = undefined;
	await new Promise<void>((resolve) => {
		// A task after the animation frame lets the busy state paint before tidy.
		const resume = () => setTimeout(resolve, 0);
		// Animation frames are paused in hidden tabs.
		if (document.hidden) resume();
		else requestAnimationFrame(resume);
	});
	try {
		const result = tidy(bibtex, options);
		bibtex = result.bibtex;
		status = { status: "success", result };
	} catch (e: unknown) {
		console.error("bibtex parse problem:", e);
		status = { status: "error", error: e };
		if (e instanceof BibTeXSyntaxError) {
			error = e;
		}
	} finally {
		running = false;
	}
}

function getOptionsFromURL(): OptionsNormalized | undefined {
	try {
		return getOptionsFromSearch(window.location.search, optionDefaults);
	} catch (e) {
		console.error("Error parsing options in URL");
		return;
	}
}
</script>

<svelte:window onpopstate={() => { options = getOptionsFromURL() ?? optionDefaults; }} />

<Editor value={bibtex} onchange={updateBibtex} errorLine={error?.line} />
<Sidebar
	{status}
	{running}
	{options}
	onchange={updateOptions}
	ontidy={handleTidy}
/>

<style>
	@font-face {
		font-family: 'IBM Plex Sans';
		font-style: normal;
		font-weight: 300;
		font-display: swap;
		src:
			local('IBM Plex Sans Light'),
			local('IBMPlexSans-Light'),
			url('@ibm/plex-sans/fonts/complete/woff2/IBMPlexSans-Light.woff2') format('woff2');
	}
	@font-face {
		font-family: 'IBM Plex Sans';
		font-style: normal;
		font-weight: 500;
		font-display: swap;
		src:
			local('IBM Plex Sans Medium'),
			local('IBMPlexSans-Medium'),
			url('@ibm/plex-sans/fonts/complete/woff2/IBMPlexSans-Medium.woff2') format('woff2');
	}
	@font-face {
		font-family: 'IBM Plex Mono';
		font-style: normal;
		font-weight: 400;
		font-display: swap;
		src:
			local('IBM Plex Mono'),
			local('IBMPlexMono'),
			url('@ibm/plex-mono/fonts/complete/woff2/IBMPlexMono-Regular.woff2') format('woff2');
	}

	:global(:root) {
		/* https://coolors.co/gradient-palette/1c222a-505f69?number=10 */
		--dark1: #1c222aff;
		--dark2: #222931ff;
		--dark3: #283038ff;
		--dark4: #2d363fff;
		--dark5: #333d46ff;
		--dark6: #39444dff;
		--dark7: #3f4b54ff;
		--dark8: #44515bff;
		--dark9: #4a5862ff;
		--dark10: #505f69ff;

		/* https://coolors.co/gradient-palette/eaeaea-968c8d?number=6 */
		--light1: #eaeaeaff;
		--light2: #d9d7d7ff;
		--light3: #c8c4c5ff;
		--light4: #b8b2b2ff;
		--light5: #a79fa0ff;
		--light6: #968c8dff;

		--red: #de3040;
		--green: #05c46b;
		--orange: #f9b653;
		--pink: #f36eb7;
		--light-blue: #71cafd;

		--main-bg: var(--dark1);
		--border-color: var(--dark6);
		--hover-bg: var(--dark3);
		--main-fg: var(--light2);
		--header-fg: var(--light1);
		--textfield-bg: var(--dark3);
		--light-gray: var(--light3);
		--dark-gray: var(--light6);

		--mono-normal: 400 14px 'IBM Plex Mono', monospace;
		--sans-normal: 300 14px 'IBM Plex Sans', sans-serif;
		--sans-h1: 500 16px 'IBM Plex Sans', sans-serif;
		--sans-h2: 500 14px 'IBM Plex Sans', sans-serif;
	}

	:global(*) {
		box-sizing: border-box;
	}
	:global(body) {
		background: var(--main-bg);
		color: var(--main-fg);
		font: var(--sans-normal);
		line-height: 1.5em;
		margin: 0;
		height: 100vh;
		height: 100dvh;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 400px;
	}
	:global(button) {
		cursor: pointer;
	}
	:global(:where(button, input, textarea, select, a[href], summary):focus) {
		outline: 2px solid var(--light-blue);
		outline-offset: 2px;
	}
	:global(:where(button, input, textarea, select, a[href], summary):focus:not(:focus-visible)) {
		outline: none;
	}
	:global(input[type='number']),
	:global(textarea) {
		background: var(--textfield-bg);
		color: var(--header-fg);
		border: 1px solid var(--border-color);
		padding: 8px;
		font: var(--sans-normal);
		border-radius: 3px;
		font-size: 15px;
		min-height: 24px;
	}
	:global(a) {
		color: inherit;
	}
	:global(p:first-child) {
		margin-top: 0;
	}
	:global(p:last-child) {
		margin-bottom: 0;
	}
	:global(.btn) {
		background: var(--main-bg);
		border: 1px solid var(--border-color);
		border-radius: 3px;
		color: var(--header-fg);
		font: var(--sans-normal);
		display: inline-block;
		margin-right: 6px;
		padding: 5px 12px;
		text-decoration: none;
	}
</style>
