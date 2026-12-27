/*
CSV Generate - sync module

Please look at the [project documentation](https://csv.js.org/generate/) for
additional information.
*/

import { normalize_options, init_state, read } from "./api/index.js";

const generate = function (options) {
  if (typeof options === "string" && /\d+/.test(options)) {
    options = parseInt(options);
  }
  if (Number.isInteger(options)) {
    options = { length: options };
  } else if (typeof options !== "object" || options === null) {
    throw Error("Invalid Argument: options must be an object or an integer");
  }
  if (!Number.isInteger(options.length)) {
    throw Error("Invalid Argument: length is not defined");
  }
  options = normalize_options(options);
  const state = init_state(options);
  const chunks = [];
  let work = true;
  let error;
  while (work) {
    read(
      options,
      state,
      options.highWaterMark,
      (chunk) => {
        chunks.push(chunk);
      },
      (err) => {
        error = err;
        work = false;
      },
    );
  }
  if (error) throw error;
  if (!options.objectMode) {
    return chunks.join("");
  } else {
    return chunks;
  }
};

export { generate };
