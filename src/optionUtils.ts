import type { BibTeXTidyOptions } from "./__generated__/optionsType.ts";
import { optionDefinitions } from "./optionDefinitions.ts";

export type CLIOptions = BibTeXTidyOptions;

export type Options = Omit<
	BibTeXTidyOptions,
	"help" | "version" | "quiet" | "backup" | "keyReplacementsPath"
>;

export type MergeStrategy = Exclude<
	BibTeXTidyOptions["merge"],
	boolean | undefined
>;
export type DuplicateRule = Exclude<
	BibTeXTidyOptions["duplicates"],
	boolean | undefined
>[number];

export type OptionsNormalized = Omit<
	Options,
	| "sortProperties"
	| "duplicates"
	| "align"
	| "merge"
	| "sort"
	| "sortFields"
	| "wrap"
	| "enclosingBraces"
	| "removeBraces"
	| "generateKeys"
	| "blankLines"
> & {
	align: number;
	sort?: string[];
	space: number;
	sortFields?: string[];
	merge?: MergeStrategy;
	duplicates?: DuplicateRule[];
	wrap?: number;
	enclosingBraces?: string[];
	removeBraces?: string[];
	generateKeys?: string;
	blankLines: boolean;
};

export function normalizeOptions(options: Options): OptionsNormalized {
	const cliOptions: CLIOptions = options;
	return Object.fromEntries(
		optionDefinitions.map((def) => {
			const key = def.key;
			const value = cliOptions[key];
			if (def.convertBoolean && typeof value === "boolean") {
				return [
					key,
					value ? def.convertBoolean.true : def.convertBoolean.false,
				];
			}
			if (typeof value === "undefined" && def.defaultValue !== undefined) {
				if (typeof def.defaultValue === "function") {
					return [key, def.defaultValue(options)];
				}
				return [key, def.defaultValue];
			}
			return [key, value];
		}),
	) as OptionsNormalized;
}
