import "should";
import { parse } from "../lib/index.js";
import { parse as parseSync } from "../lib/sync.js";

describe("Option `on_skip`", function () {
  it("validation", function () {
    (() => {
      parse("", { on_skip: 1 }, () => {});
    }).should.throw("Invalid Option: on_skip must be a function, got 1");
  });

  it("skips malformed records when on_skip is null", function () {
    const records = parseSync("a,b\ninvalid\nc,d", {
      skip_records_with_error: true,
      on_skip: null,
    });
    records.should.eql([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
});
