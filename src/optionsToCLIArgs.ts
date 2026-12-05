import {
	type OptionDefinition,
	optionDefinitions,
} from "./optionDefinitions.ts";
import type { CLIOptions, Options } from "./optionUtils.ts";

function optionToCLI<K extends keyof CLIOptions>(
	def: OptionDefinition<K>,
	options: CLIOptions,
): string | undefined {
	return def.toCLI?.(options[def.key], options);
}

export function optionsToCLIArgs(options: Options): string[] {
	return optionDefinitions
		.map((def) => optionToCLI(def, options))
		.filter((arg) => typeof arg === "string");
}
