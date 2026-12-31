import "should";
import { parse } from "../lib/index.js";
import { parse as parseSync } from "../lib/sync.js";

describe("Option `skip_records_with_error`", function () {
  it("discards a skipped header before mapping the next row", function () {
    const skipped = [];
    const records = parseSync("metadata\nname,age\nJane,30\n", {
      columns: (fields) => (fields.length === 2 ? fields : null),
      skip_records_with_error: true,
      raw: true,
      on_skip: (err, raw) => skipped.push([err.code, raw]),
    });
    records.should.eql([
      { record: { name: "Jane", age: "30" }, raw: "Jane,30\n" },
    ]);
    skipped.should.eql([["CSV_INVALID_COLUMN_MAPPING", "metadata\n"]]);
  });

  it("validation", function () {
    (() => {
      parse("", { skip_records_with_error: 1 }, () => {});
    }).should.throw(
      "Invalid Option: skip_records_with_error must be a boolean, got 1",
    );
    (() => {
      parse("", { skip_records_with_error: "oh no" }, () => {});
    }).should.throw(
      'Invalid Option: skip_records_with_error must be a boolean, got "oh no"',
    );
  });
});
