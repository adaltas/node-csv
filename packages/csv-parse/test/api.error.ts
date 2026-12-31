import "should";
import { parse, CsvError, normalize_options } from "../lib/index.js";
import { parse as parseSync } from "../lib/sync.js";
import { assert_error } from "./api.assert_error.js";

describe("API error", function () {
  it("set code", function () {
    const err = new CsvError("CSV_UNKNOWN_ERROR", ["a", "b", "c"]);
    err.code.should.eql("CSV_UNKNOWN_ERROR");
  });

  it("convert array message to string", function () {
    const err = new CsvError("CSV_UNKNOWN_ERROR", ["a", "b", "c"]);
    err.message.should.eql("a b c");
  });

  it("set additional context information", function () {
    const options = normalize_options({});
    type UnknowError = CsvError & { a: number; b: number };
    const err: UnknowError = new CsvError("CSV_UNKNOWN_ERROR", "msg", options, {
      a: 1,
      b: 2,
    }) as UnknowError;
    err.a.should.eql(1);
    err.b.should.eql(2);
  });

  it("reports inconsistent fields when a cast returns a bigint", function () {
    (() => parseSync("1,2\n9007199254740993", { cast: BigInt })).should.throw({
      code: "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH",
      record: ["9007199254740993"],
    });
  });

  it("keeps bigint fields when relaxing the column count", function () {
    const records = parseSync("9007199254740993", {
      columns: ["id", "name"],
      cast: BigInt,
      relax_column_count: true,
    });
    records.should.eql([{ id: BigInt("9007199254740993") }]);
  });

  it("skips a record with a nested bigint and continues parsing", function (next) {
    const errors: CsvError[] = [];
    parse(
      "9007199254740993\n42,valid",
      {
        columns: ["customer", "name"],
        cast: (value, { column }) =>
          column === "customer" ? { id: BigInt(value) } : value,
        skip_records_with_error: true,
        on_skip: (err) => {
          if (err) errors.push(err);
        },
      },
      (err, records) => {
        if (err) return next(err);
        errors.length.should.eql(1);
        assert_error(errors[0], {
          code: "CSV_RECORD_INCONSISTENT_COLUMNS",
          record: [{ id: "9007199254740993" }],
        });
        records.should.eql([{ customer: { id: BigInt(42) }, name: "valid" }]);
        next();
      },
    );
  });

  it("errors are enriched by context", function (next) {
    parse('a"b', (err) => {
      if (!err) return next(Error("Invalid assertion"));
      assert_error(err, {
        message: /Invalid Opening Quote/,
        code: "INVALID_OPENING_QUOTE",
        column: 0,
        empty_lines: 0,
        header: false,
        index: 0,
        invalid_field_length: 0,
        quoting: false,
        lines: 1,
        records: 0,
        field: "a",
      });
      next();
    });
  });
});
