import { CsvError, transform } from "./api/index.js";
import { normalize_options } from "./api/normalize_options.js";

const parse = function (data, opts = {}) {
  const parser = transform(opts);
  if (typeof data === "string") {
    data = Buffer.from(data, parser.options.encoding || "utf8");
  }
  const records =
    parser.options.objname === undefined ? [] : Object.create(null);
  const push = (record) => {
    if (parser.options.objname === undefined) records.push(record);
    else {
      records[record[0]] = record[1];
    }
  };
  const close = () => {};
  const error = parser.parse(data, true, push, close);
  if (error !== undefined) throw error;
  return records;
};

export { parse, CsvError, normalize_options };
