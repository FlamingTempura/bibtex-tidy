// @vitest-environment happy-dom

import { fireEvent, render, screen } from "@testing-library/svelte";
import "@testing-library/jest-dom/vitest";
import { tick } from "svelte";
import { tidy } from "../index.ts";
import App from "./App.svelte";
import * as urlOptions from "./urlOptions.ts";

vi.mock("../index.ts", async (importOriginal) => {
	const actual = await importOriginal<typeof import("../index.ts")>();
	return { ...actual, tidy: vi.fn(actual.tidy) };
});

vi.mock("./editor.ts", () => ({
	createEditor: () => ({
		view: {},
		addEventListener: vi.fn(),
		setErrorLine: vi.fn(),
		setValue: vi.fn(),
		destroy: vi.fn(),
	}),
}));

describe("App tidy scheduling", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.mocked(tidy).mockClear();
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it("shows the busy state and yields past the frame before tidying", async () => {
		vi.spyOn(document, "hidden", "get").mockReturnValue(false);
		let frame: FrameRequestCallback | undefined;
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
			frame = callback;
			return 1;
		});
		render(App);
		const button = screen.getByRole("button", { name: "Tidy" });
		await fireEvent.click(button);

		expect(button).toBeDisabled();
		expect(tidy).not.toHaveBeenCalled();
		expect(frame).toBeDefined();
		frame?.(0);
		expect(tidy).not.toHaveBeenCalled();

		await vi.runOnlyPendingTimersAsync();
		await tick();
		expect(tidy).toHaveBeenCalledTimes(1);
		expect(button).toBeEnabled();
		expect(screen.getByRole("alert")).toBeInTheDocument();
	});

	it("finishes in hidden tabs without waiting for an animation frame", async () => {
		vi.spyOn(document, "hidden", "get").mockReturnValue(true);
		const frame = vi.spyOn(window, "requestAnimationFrame");
		render(App);
		const button = screen.getByRole("button", { name: "Tidy" });
		await fireEvent.click(button);

		expect(button).toBeDisabled();
		expect(frame).not.toHaveBeenCalled();
		await vi.runOnlyPendingTimersAsync();
		await tick();
		expect(tidy).toHaveBeenCalledTimes(1);
		expect(button).toBeEnabled();
	});
});

it("stops handling URL changes after unmounting", async () => {
	const parseOptions = vi.spyOn(urlOptions, "getOptionsFromSearch");
	try {
		const { unmount } = render(App);
		parseOptions.mockClear();
		await fireEvent(window, new PopStateEvent("popstate"));
		expect(parseOptions).toHaveBeenCalledTimes(1);

		unmount();
		parseOptions.mockClear();
		await fireEvent(window, new PopStateEvent("popstate"));
		expect(parseOptions).not.toHaveBeenCalled();
	} finally {
		parseOptions.mockRestore();
	}
});
