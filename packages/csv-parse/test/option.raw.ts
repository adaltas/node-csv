import "should";
import dedent from "dedent";
import { parse } from "../lib/index.js";

describe("Option `raw`", function () {
  it("validation", function () {
    parse("", { raw: undefined }, () => {});
    parse("", { raw: null }, () => {});
    parse("", { raw: false }, () => {});
  });

  it("includes escape chars", function (next) {
    const str = dedent`
    "hello""world",LOL
    `;
    parse(str, { raw: true, escape: '"' }, (err, records) => {
      if (err) return next(err);
      const record = records[0] as unknown as { record: string[]; raw: string };
      record.raw.should.eql(str);
      record.record.should.eql(['hello"world', "LOL"]);
      next();
    });
  });

  it("includes line breaks", function (next) {
    parse(
      dedent`
      hello
      my
      friend
    `,
      { raw: true, escape: '"' },
      (err, records) => {
        if (err) return next(err);
        const record = records[1] as unknown as {
          record: string[];
          raw: string;
        };
        record.raw.should.match(/\n$/);
        next();
      },
    );
  });

  it("excludes full comment lines but keeps inline comments", function (next) {
    parse(
      "# leading\n1,a\n# between\n2,b# inline",
      { comment: "#", raw: true },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([
          { record: ["1", "a"], raw: "1,a\n" },
          { record: ["2", "b"], raw: "2,b# inline" },
        ]);
        next();
      },
    );
  });

  it("excludes skipped empty lines", function (next) {
    parse(
      "\n\n1,a\n\n2,b",
      { raw: true, skip_empty_lines: true },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([
          { record: ["1", "a"], raw: "1,a\n" },
          { record: ["2", "b"], raw: "2,b" },
        ]);
        next();
      },
    );
  });

  it("has the inner line breaks", function (next) {
    const str = dedent`
    foo,"b
    a
    r"
    `;
    parse(str, { raw: true, escape: '"' }, (err, records) => {
      if (err) return next(err);
      const record = records[0] as unknown as { record: string[]; raw: string };
      record.raw.should.eql(str);
      next();
    });
  });

  it("preserve columns", function (next) {
    parse(
      dedent`
        name,last name
        Boudreau,Jonathan
      `,
      { raw: true, columns: ["FIELD_1", false] },
      (err, records) => {
        if (err) return next(err);
        const record = records[0] as unknown as {
          record: string[];
          raw: string;
        };
        record.raw.should.eql("name,last name\n");
        record.record.should.eql({ FIELD_1: "name" });
        next();
      },
    );
  });
});
