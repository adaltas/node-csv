import "should";
import { parse } from "../lib/index.js";
import { assert_error } from "./api.assert_error.js";

describe("Option `comment_no_infix`", function () {
  it("validation", function () {
    parse("", { comment_no_infix: undefined }, () => {});
    parse("", { comment_no_infix: null }, () => {});
    parse("", { comment_no_infix: false }, () => {});
    parse("", { comment_no_infix: true }, () => {});
  });

  it("with `true`, field starting with comment", function (next) {
    parse(
      "a,#,c",
      {
        comment: "#",
        comment_no_infix: true,
      },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([["a", "#", "c"]]);
        next();
      },
    );
  });

  it("with `true`, field not starting with comment", function (next) {
    parse(
      "a,b#,c",
      {
        comment: "#",
        comment_no_infix: true,
      },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([["a", "b#", "c"]]);
        next();
      },
    );
  });

  it("keeps a delimiter after an empty quoted field", function (next) {
    parse(
      '# skip\n""#second',
      { comment: "#", comment_no_infix: true, delimiter: "#" },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([["", "second"]]);
        next();
      },
    );
  });

  it("rejects an inline comment after a closing quote", function (next) {
    parse('"value"#tail', { comment: "#", comment_no_infix: true }, (err) => {
      if (!err) return next(Error("Expected an invalid closing quote"));
      assert_error(err, { code: "CSV_INVALID_CLOSING_QUOTE" });
      next();
    });
  });

  it("with `false`", function (next) {
    parse(
      "a,b#,c",
      {
        comment: "#",
        comment_no_infix: false,
      },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([["a", "b"]]);
        next();
      },
    );
  });
});
