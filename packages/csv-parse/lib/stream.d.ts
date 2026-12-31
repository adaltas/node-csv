import { Options } from "./index.js";

declare function parse(options?: Options): TransformStream;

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
