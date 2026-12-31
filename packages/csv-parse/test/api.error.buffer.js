import assert from "node:assert/strict";
import { parse, CsvError } from "../lib/sync.js";
import { parse as parseCallback } from "../lib/index.js";

describe("API error with raw buffers", function () {
  it("delivers the CSV error to the callback", function (next) {
    parseCallback("a,b\nc", { encoding: null, raw: true }, (error) => {
      assert.ok(error instanceof CsvError);
      assert.equal(error.code, "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH");
      assert.deepEqual(error.raw, Buffer.from("c"));
      next();
    });
  });

  for (const encoding of [null, false]) {
    it(`retains raw bytes with encoding ${encoding}`, function () {
      const records = parse(Buffer.from("a,b\nc"), {
        encoding,
        raw: true,
        info: true,
        relax_column_count: true,
      });
      assert.deepEqual(
        records.map(({ record }) => record),
        [[Buffer.from("a"), Buffer.from("b")], [Buffer.from("c")]],
      );
      const error = records[1].info.error;
      assert.ok(error instanceof CsvError);
      assert.equal(error.code, "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH");
      assert.deepEqual(error.raw, Buffer.from("c"));
      records[1].raw[0] = 0;
      assert.deepEqual(error.raw, Buffer.from("c"));
    });
  }

  it("reports the CSV error when strict column counts are enabled", function () {
    assert.throws(() => parse("a,b\nc", { encoding: null, raw: true }), {
      code: "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH",
    });
  });

  it("skips invalid rows when requested", function () {
    const errors = [];
    const records = parse("a,b\nc\nd,e", {
      encoding: null,
      raw: true,
      skip_records_with_error: true,
      on_skip: (error) => errors.push(error),
    });
    assert.deepEqual(
      records.map(({ record }) => record),
      [
        [Buffer.from("a"), Buffer.from("b")],
        [Buffer.from("d"), Buffer.from("e")],
      ],
    );
    assert.equal(errors.length, 1);
    assert.equal(errors[0].code, "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH");
  });
});
