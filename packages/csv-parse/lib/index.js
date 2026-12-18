/*
CSV Parse

Please look at the [project documentation](https://csv.js.org/parse/) for
additional information.
*/

import { Transform } from "stream";
import { is_object } from "./utils/is_object.js";
import { transform } from "./api/index.js";
import { CsvError } from "./api/CsvError.js";
import { normalize_options } from "./api/normalize_options.js";

class Parser extends Transform {
  constructor(opts = {}) {
    super({ ...{ readableObjectMode: true }, ...opts, encoding: null });
    this.api = transform({
      on_skip: (err, chunk) => {
        this.emit("skip", err, chunk);
      },
      ...opts,
    });
    // Backward compatibility
    this.state = this.api.state;
    this.options = this.api.options;
    this.info = this.api.info;
  }
  _read(size) {
    if (this._pendingParse && !this.state.stop) {
      const { end, callback } = this._pendingParse;
      this._pendingParse = undefined;
      this._parse(undefined, end, callback);
    }
    // Resuming may have finished the chunk without pushing another record.
    // Let Transform release the pending write and request the next chunk.
    super._read(size);
  }
  _destroy(err, callback) {
    if (this._pendingParse) {
      const pending = this._pendingParse;
      this._pendingParse = undefined;
      this.removeListener("end", this._finishParse);
      this.state.previousBuf = undefined;
      pending.callback(err || new Error("Parser destroyed while parsing"));
    }
    super._destroy(err, callback);
  }
  _finishParse() {
    const { callback } = this._pendingParse;
    this._pendingParse = undefined;
    callback();
  }
  // Implementation of `Transform._transform`
  _transform(buf, _, callback) {
    this._parse(buf, false, callback);
  }
  // Implementation of `Transform._flush`
  _flush(callback) {
    this._parse(undefined, true, callback);
  }
  _parse(buf, end, callback) {
    if (this.state.stop === true) {
      callback();
      return;
    }
    const err = this.api.parse(
      buf,
      end,
      (record) => this.push(record),
      () => {
        this.push(null);
        if (end) {
          if (typeof this.destroy === "function") {
            this.on("end", this.destroy);
          }
          return;
        }
        // Let buffered records be consumed before closing the writable side.
        // The source can still write chunks before the readable end event.
        this.on("end", () => {
          this.end(() => {
            // The stream polyfill of the browser builds has no `destroy` (#409)
            if (typeof this.destroy === "function") {
              this.destroy();
            }
          });
        });
      },
    );
    if (this.destroyed) {
      // A data listener may have destroyed the stream during push().
      this.state.previousBuf = undefined;
      callback(this.errored || new Error("Parser destroyed while parsing"));
    } else if (err === false) {
      // Hold the write or flush callback until the reader asks for more records.
      this._pendingParse = { end, callback };
    } else if (
      !end &&
      err === undefined &&
      this.state.stop &&
      !this.readableEnded
    ) {
      // Hold back upstream input until the final records have been consumed.
      this._pendingParse = { end, callback };
      this.once("end", this._finishParse);
    } else {
      if (err !== undefined) this.state.stop = true;
      callback(err);
    }
  }
}

const parse = function () {
  let data, options, callback;
  for (const i in arguments) {
    const argument = arguments[i];
    const type = typeof argument;
    if (
      data === undefined &&
      (typeof argument === "string" || Buffer.isBuffer(argument))
    ) {
      data = argument;
    } else if (options === undefined && is_object(argument)) {
      options = argument;
    } else if (callback === undefined && type === "function") {
      callback = argument;
    } else {
      throw new CsvError(
        "CSV_INVALID_ARGUMENT",
        ["Invalid argument:", `got ${JSON.stringify(argument)} at index ${i}`],
        options || {},
      );
    }
  }
  const parser = new Parser(options);
  if (callback) {
    const records =
      parser.options.objname === undefined ? [] : Object.create(null);
    parser.on("readable", function () {
      let record;
      while ((record = this.read()) !== null) {
        if (parser.options.objname === undefined) {
          records.push(record);
        } else {
          Object.assign(records, {
            [record[0]]: record[1],
            // writable: true,
            // enumerable: true,
            // configurable: true
          });
        }
      }
    });
    parser.on("error", function (err) {
      callback(err, undefined, parser.api.__infoDataSet());
    });
    parser.on("end", function () {
      callback(undefined, records, parser.api.__infoDataSet());
    });
  }
  if (data !== undefined) {
    const writer = function () {
      parser.write(data);
      parser.end();
    };
    // Support Deno, Rollup doesn't provide a shim for setImmediate
    if (typeof setImmediate === "function") {
      setImmediate(writer);
    } else {
      setTimeout(writer, 0);
    }
  }
  return parser;
};

export { CsvError, parse, Parser, normalize_options };
