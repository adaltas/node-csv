import type { OptionDelimiterAuto, Options } from "csv-parse";

export const delimiterAuto: OptionDelimiterAuto = {
  preferred: { ",": 1 },
  score: (info, options) => info.total * options.size,
  size: 8,
};

export const options: Options = { delimiter_auto: delimiterAuto };
