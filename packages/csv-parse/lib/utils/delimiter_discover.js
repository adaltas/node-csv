import { normalize_options } from "../api/normalize_options.js";

// Count only the unquoted text of each logical record. The delimiter is still
// unknown, so validating field boundaries here would reject ordinary quoted CSV.
const count_sample = function (sample, syntax, count) {
  const encoding = syntax.encoding || "utf8";
  const quote = syntax.quote?.toString(encoding);
  const escape = syntax.escape?.toString(encoding);
  const comment = syntax.comment?.toString(encoding);
  const auto_newline = syntax.record_delimiter.length === 0;
  let newlines = auto_newline
    ? ["\r\n", "\n", "\r"]
    : syntax.record_delimiter.map((delimiter) => delimiter.toString(encoding));
  let line = 0;
  let record_start = 0;
  let quoting = false;
  let comment_start = -1;
  for (let pos = 0; pos < sample.length;) {
    if (
      quoting &&
      escape &&
      sample.startsWith(escape, pos) &&
      (escape !== quote || sample.startsWith(quote, pos + escape.length))
    ) {
      pos += escape.length;
      pos += sample.startsWith(quote, pos) ? quote.length : 1;
      continue;
    }
    if (comment_start === -1 && quote && sample.startsWith(quote, pos)) {
      quoting = !quoting;
      pos += quote.length;
      continue;
    }
    if (!quoting) {
      const newline = newlines.find((value) => sample.startsWith(value, pos));
      if (newline) {
        if (comment_start !== record_start) line++;
        if (auto_newline && newlines.length > 1) newlines = [newline];
        pos += newline.length;
        record_start = pos;
        comment_start = -1;
        continue;
      }
      if (
        comment_start === -1 &&
        comment &&
        sample.startsWith(comment, pos) &&
        (!syntax.comment_no_infix || pos === record_start)
      ) {
        comment_start = pos;
      }
      if (comment_start === -1) count(sample.charCodeAt(pos), line);
    }
    pos++;
  }
};

// Discussed in [issue #400](https://github.com/adaltas/node-csv/issues/400)
// See https://github.com/python/cpython/blob/ea1b1c579f600cc85d145c60862b2e6b98701b24/Lib/csv.py#L349
const delimiter_discover = function (records, options, syntax) {
  // Normalize the configuration
  syntax ??= normalize_options({ delimiter_auto: true });
  options ??= syntax.delimiter_auto;
  // Info array initialization, 127 entries, one per char code
  const info = Array(127)
    .fill()
    .map(() => ({ lines: [] }));
  const count = (code, line) => {
    if (info[code].lines[line] === undefined) info[code].lines[line] = 0;
    info[code].lines[line]++;
  };
  if (Buffer.isBuffer(records))
    records = records.toString(syntax.encoding || "utf8");
  if (typeof records === "string") {
    count_sample(records, syntax, count);
  } else {
    records.forEach(([record], line) => {
      for (let i = 0; i < record.length; i++) count(record.charCodeAt(i), line);
    });
  }
  // Traverse each char code, compute the score
  info.map((info, i) => {
    info.char_code = i;
    info.std = std(info.lines);
    info.total = info.lines.reduce((acc, val) => acc + val, 0);
    info.preferred = !!options.preferred[i];
    info.score = options.score(info, options);
  });
  // Extract the dominant character
  const result = info.reduce(
    (acc, info) => (acc.score > info.score ? acc : info),
    {},
  );
  return String.fromCharCode(result.char_code);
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
