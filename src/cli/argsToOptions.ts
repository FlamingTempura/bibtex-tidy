import {
	type OptionDefinition,
	optionDefinitions,
} from "../optionDefinitions.ts";
import type { CLIOptions } from "../optionUtils.ts";
import { parseCLIArguments } from "../parsers/argsParser.ts";

const cliOptions: Record<
	string,
	{
		takesValues: boolean;
		valueLimit?: number;
		apply: (options: CLIOptions, args: string[]) => void;
	}
> = {};

function registerOption<K extends keyof CLIOptions>(def: OptionDefinition<K>) {
	for (const [cliArg, value] of Object.entries(def.cli)) {
		cliOptions[cliArg] = {
			takesValues: typeof value === "function",
			valueLimit: def.valueLimit,
			apply: (options, args) => {
				options[def.key] = typeof value === "function" ? value(args) : value;
			},
		};
	}
}

optionDefinitions.forEach(registerOption);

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
		(key) => cliOptions[key]?.takesValues ?? true,
		(key) => cliOptions[key]?.valueLimit,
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

		cliOption.apply(options, values);
	}

	return { inputFiles, options, unknownArgs };
}
