import "should";
import { CsvError, normalize_options, stringify } from "../lib/index.js";
import { stringify as stringifySync } from "../lib/sync.js";

describe("Option `header_as_comment`", function () {
  it("validation", function () {
    (() => {
      stringify([{ a: 1, b: 2 }], { header_as_comment: 123 });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER_AS_COMMENT",
      message:
        "option `header_as_comment` must be a boolean, a string or a buffer, got 123",
    });
  });

  it("validation with function options", function () {
    (() => {
      stringify([{ a: 1, b: 2 }], {
        header_as_comment: 123,
        on_record: () => {},
      });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER_AS_COMMENT",
      message:
        "option `header_as_comment` must be a boolean, a string or a buffer, got 123",
    });
    (() => {
      stringifySync([{ a: 1, b: 2 }], {
        header_as_comment: 123,
        on_record: () => {},
      });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER_AS_COMMENT",
      message:
        "option `header_as_comment` must be a boolean, a string or a buffer, got 123",
    });
  });

  it("normalize_options returns validation error tuple", function () {
    for (const opts of [
      { header_as_comment: 123 },
      { header_as_comment: 123, on_record: () => {} },
    ]) {
      const [err, options] = normalize_options(opts);
      err.should.be.an.instanceOf(CsvError);
      err.should.match({
        code: "CSV_INVALID_OPTION_HEADER_AS_COMMENT",
        message:
          "option `header_as_comment` must be a boolean, a string or a buffer, got 123",
      });
      (options === undefined).should.be.true();
    }
  });

  it("report invalid local header_as_comment option returned by cast", function (next) {
    stringify(
      [["invalid cast"]],
      {
        cast: {
          string: (value) => ({
            value,
            header_as_comment: 123,
          }),
        },
      },
      (err) => {
        if (!err)
          return next(Error("Expected a header_as_comment validation error"));
        err.should.be.an.instanceOf(CsvError);
        err.should.match({
          code: "CSV_INVALID_OPTION_HEADER_AS_COMMENT",
          message:
            "option `header_as_comment` must be a boolean, a string or a buffer, got 123",
        });
        next();
      },
    );
  });

  it("throw invalid local header_as_comment option returned by cast in sync API", function () {
    (() => {
      stringifySync([["invalid cast"]], {
        on_record: () => {},
        cast: {
          string: (value) => ({
            value,
            header_as_comment: 123,
          }),
        },
      });
    }).should.throw({
      code: "CSV_INVALID_OPTION_HEADER_AS_COMMENT",
      message:
        "option `header_as_comment` must be a boolean, a string or a buffer, got 123",
    });
  });
});
