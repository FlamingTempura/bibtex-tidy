import { optionDefinitions } from "../optionDefinitions.ts";
import type { CLIOptions } from "../optionUtils.ts";
import { parseCLIArguments } from "../parsers/argsParser.ts";

const cliOptions: Record<string, { option: keyof CLIOptions; value: unknown }> =
	{};

for (const opt of optionDefinitions) {
	for (const [cliArg, val] of Object.entries(opt.cli)) {
		cliOptions[cliArg] = { option: opt.key as keyof CLIOptions, value: val };
	}
}

/**
 * <input files> <options> <options> <input files>
 * @param skipInputArgs When stdin is available, keep trailing values on the
 * option that accepts them. For example, `--output foo.bib` uses `foo.bib`
 * as a destination when no input path is given.
 */
export function argsToOptions(
	argv: string[],
	skipInputArgs?: boolean,
): {
	inputFiles: string[];
	options: CLIOptions;
	unknownArgs: string[];
} {
	const { "": inputPaths, ...kvs } = parseCLIArguments(
		argv,
		skipInputArgs,
		(key) => !cliOptions[key] || typeof cliOptions[key].value === "function",
	);

	const options: CLIOptions = {};
	const inputFiles = inputPaths ?? [];
	const unknownArgs: string[] = [];

	for (const [key, values] of Object.entries(kvs)) {
		const cliOption = cliOptions[key];
		if (!cliOption) {
			unknownArgs.push(key);
			continue;
		}

		if (typeof cliOption.value === "function") {
			options[cliOption.option] = cliOption.value(values);
		} else {
			//@ts-expect-error tricky typing
			options[cliOption.option] =
				cliOption.value as CLIOptions[typeof cliOption.option];
		}
	}

	return { inputFiles, options, unknownArgs };
}
