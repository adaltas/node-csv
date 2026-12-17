import "should";
import { parse } from "../../csv-parse/lib/sync.js";
import { stringify } from "../lib/index.js";
import { stringify as stringifySync } from "../lib/sync.js";

describe("Option `delimiter`", function () {
  it("validation", function () {
    (() => {
      stringify([], { delimiter: true });
    }).should.throw({
      code: "CSV_OPTION_DELIMITER_INVALID_TYPE",
      message: "option `delimiter` must be a buffer or a string, got true",
    });
    (() => {
      stringify([], { delimiter: false });
    }).should.throw({
      code: "CSV_OPTION_DELIMITER_INVALID_TYPE",
      message: "option `delimiter` must be a buffer or a string, got false",
    });
    (() => {
      stringify([], { delimiter: 123 });
    }).should.throw({
      code: "CSV_OPTION_DELIMITER_INVALID_TYPE",
      message: "option `delimiter` must be a buffer or a string, got 123",
    });
  });
  it("quote a field that would fuse with a multi-character delimiter", function (next) {
    // "a:" + "::" emits "a:::", which parse re-tokenizes as two fields, so the
    // field must be quoted to round-trip (RFC 4180 §2.6, generalized to
    // multi-character delimiters).
    stringify([["a:", "b"]], { delimiter: "::", eof: false }, (err, data) => {
      if (err) return next(err);
      data.toString().should.eql('"a:"::b');
      next();
    });
  });
  it("does not quote when the tail cannot fuse with the delimiter", function (next) {
    // "a:" + ":x" emits "a::x"; ":x" never starts inside "a:", so no quoting.
    stringify([["a:", "b"]], { delimiter: ":x", eof: false }, (err, data) => {
      if (err) return next(err);
      data.toString().should.eql("a::xb");
      next();
    });
  });
  it("quotes a field that would form a record delimiter across a field separator", function () {
    const options = { delimiter: "bc", record_delimiter: "ab" };
    const records = [["a", "x"]];
    const csv = stringifySync(records, options);
    csv.should.eql('"a"bcxab');
    parse(csv, options).should.eql(records);
  });
  it("quotes a field that would form a field delimiter across a record separator", function () {
    const options = { delimiter: "ab", record_delimiter: "bc" };
    const records = [
      ["x", "a"],
      ["y", "z"],
    ];
    const csv = stringifySync(records, { ...options, eof: false });
    csv.should.eql('xab"a"bcyabz');
    parse(csv, options).should.eql(records);
  });
});
