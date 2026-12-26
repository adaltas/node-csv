import { Options, OptionsWithColumns } from "./index.js";

declare function parse<T = unknown, U = T>(
  input: Buffer | string | Uint8Array,
  options: OptionsWithColumns<T, U>,
): T[];
declare function parse(
  input: Buffer | string | Uint8Array,
  options: Options,
): string[][];
declare function parse(input: Buffer | string | Uint8Array): string[][];

export { parse };

export {
  CastingContext, // Deprecated
  CastingFunction,
  CastingDateFunction,
  ColumnOption,
  Options,
  OptionsNormalized,
  OptionsWithColumns,
  Info,
  InfoCallback,
  InfoDataSet,
  InfoRecord,
  InfoField,
  OnRecordContext,
  CsvErrorCode,
  CsvError,
  normalize_options,
} from "./index.js";
