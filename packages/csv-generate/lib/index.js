/*
CSV Generate - main module

Please look at the [project documentation](https://csv.js.org/generate/) for
additional information.
*/

import stream from "stream";
import util from "util";
import { normalize_options, init_state, read } from "./api/index.js";

const Generator = function (options = {}) {
  this.options = normalize_options(options);
  // Call parent constructor
  stream.Readable.call(this, this.options);
  this.state = init_state(this.options);
  return this;
};
util.inherits(Generator, stream.Readable);

// Stop the generation.
Generator.prototype.end = function () {
  this.state.ended = true;
  this.push(null);
};
// Put new data into the read queue.
Generator.prototype._read = function (size) {
  setImmediate(() => {
    this.__read(size);
  });
};
Generator.prototype.__read = function (size) {
  read(
    this.options,
    this.state,
    size,
    (chunk) => {
      this.__schedule(() => {
        this.state.count_written++;
        this.push(chunk);
      });
    },
    (err) => {
      this.__schedule(() => {
        if (err) {
          this.destroy(err);
        } else {
          this.push(null);
        }
      });
    },
  );
};
// Apply the `sleep` option. Pushing chunks and closing the stream go through
// the same queue, timers of equal duration fire in order, the stream is
// closed after its last chunk.
Generator.prototype.__schedule = function (fn) {
  if (this.options.sleep > 0) setTimeout(fn, this.options.sleep);
  else fn();
};

const generate = function () {
  let options;
  let callback;
  if (arguments.length === 2) {
    options = arguments[0];
    callback = arguments[1];
  } else if (arguments.length === 1) {
    if (typeof arguments[0] === "function") {
      options = {};
      callback = arguments[0];
    } else {
      options = arguments[0];
    }
  } else if (arguments.length === 0) {
    options = {};
  }
  const generator = new Generator(options);
  if (callback) {
    const data = [];
    generator.on("readable", function () {
      let d;
      while ((d = generator.read()) !== null) {
        data.push(d);
      }
    });
    generator.on("error", callback);
    generator.on("end", function () {
      if (generator.options.objectMode) {
        callback(null, data);
      } else {
        if (generator.options.encoding) {
          callback(null, data.join(""));
        } else {
          callback(null, Buffer.concat(data));
        }
      }
    });
  }
  return generator;
};

export { generate, Generator };
