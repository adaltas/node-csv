import { normalize_options } from "../api/normalize_options.js";
import { transform } from "../api/index.js";

// Discussed in [issue #400](https://github.com/adaltas/node-csv/issues/400)
// See https://github.com/python/cpython/blob/ea1b1c579f600cc85d145c60862b2e6b98701b24/Lib/csv.py#L349
const delimiter_discover = function (records, options, encoding) {
  // Normalize the configuration
  if (!options) {
    ({ delimiter_auto: options } = normalize_options({ delimiter_auto: true }));
  }
  // Convert String to Buffer
  if (typeof records === "string") {
    records = Buffer.from(records);
  }
  // Convert Buffer to an array of records
  if (Buffer.isBuffer(records)) {
    records = ((data) => {
      const records = [];
      const parser = transform({
        delimiter: [],
        // Characters are counted on strings, `null` would return buffers
        encoding: encoding ?? undefined,
      });
      const push = (record) => records.push(record);
      const close = () => {};
      const error = parser.parse(data, true, push, close);
      if (error !== undefined) throw error;
      return records;
    })(records);
  }
  // Store the occurences of each encountered character for each record
  // Characters are identified by their code point and not by their UTF-16 code
  // unit, otherwise a character outside the BMP, like an emoji, is counted as
  // two surrogates and a lone surrogate may be elected as the delimiter.
  // Structure is `info.get(<code_point>).lines[<record_index>] = <count_occurence>`
  const info = new Map();
  // Traverse each records, count occurences per char code
  records.forEach(([record], line) => {
    for (const char of record) {
      const code = char.codePointAt(0);
      let char_info = info.get(code);
      if (char_info === undefined) {
        char_info = { lines: [] };
        info.set(code, char_info);
      }
      if (char_info.lines[line] === undefined) char_info.lines[line] = 0;
      char_info.lines[line]++;
    }
  });
  // Traverse each char code, compute the score
  for (const [code, char_info] of info) {
    char_info.char_code = code;
    char_info.std = std(char_info.lines);
    char_info.total = char_info.lines.reduce((acc, val) => acc + val, 0);
    char_info.preferred = !!options.preferred[code];
    char_info.score = options.score(char_info, options);
  }
  // Extract the dominant character
  const result = info
    .values()
    .reduce((acc, info) => (acc.score > info.score ? acc : info), {});
  return result.char_code ? String.fromCodePoint(result.char_code) : "";
};

const std = function (array) {
  const n = array.length;
  if (n === 0) return 0;
  const mean = array.reduce((a, b) => a + b) / n;
  return Math.sqrt(
    array.map((x) => Math.pow(x - mean, 2)).reduce((a, b) => a + b) / n,
  );
};

export { delimiter_discover };
