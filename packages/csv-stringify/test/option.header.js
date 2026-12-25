import "should";
import { CsvError, normalize_options, stringify } from "../lib/index.js";
import { stringify as stringifySync } from "../lib/sync.js";

describe("Option `header`", function () {
  it("validation", function () {
    stringify([{ a: 1, b: 2 }], { header: true });
    (() => {
      stringify([{ a: 1, b: 2 }], { header: "a string" });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER",
      message: 'option `header` is expected to be a boolean, got "a string"',
    });
  });

  it("validation with function options", function () {
    (() => {
      stringify([{ a: 1, b: 2 }], {
        header: "a string",
        on_record: () => {},
      });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER",
      message: 'option `header` is expected to be a boolean, got "a string"',
    });
    (() => {
      stringifySync([{ a: 1, b: 2 }], {
        header: "a string",
        on_record: () => {},
      });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER",
      message: 'option `header` is expected to be a boolean, got "a string"',
    });
  });

  it("normalize_options returns validation error tuple", function () {
    for (const opts of [
      { header: "a string" },
      { header: "a string", on_record: () => {} },
    ]) {
      const [err, options] = normalize_options(opts);
      err.should.be.an.instanceOf(CsvError);
      err.should.match({
        code: "CSV_INVALID_OPTION_HEADER",
        message: 'option `header` is expected to be a boolean, got "a string"',
      });
      (options === undefined).should.be.true();
    }
  });

  it("report invalid local header option returned by cast", function (next) {
    stringify(
      [["invalid cast"]],
      {
        cast: {
          string: (value) => ({
            value,
            header: "a string",
          }),
        },
      },
      (err) => {
        if (!err) return next(Error("Expected a header validation error"));
        err.should.be.an.instanceOf(CsvError);
        err.should.match({
          code: "CSV_INVALID_OPTION_HEADER",
          message:
            'option `header` is expected to be a boolean, got "a string"',
        });
        next();
      },
    );
  });

  it("throw invalid local header option returned by cast in sync API", function () {
    (() => {
      stringifySync([["invalid cast"]], {
        on_record: () => {},
        cast: {
          string: (value) => ({
            value,
            header: "a string",
          }),
        },
      });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER",
      message: 'option `header` is expected to be a boolean, got "a string"',
    });
  });
});
