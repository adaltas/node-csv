import "should";
import { runInNewContext } from "node:vm";
import dedent from "dedent";
import { stringify } from "../lib/index.js";
import { stringify as stringifySync } from "../lib/sync.js";

describe("Option `cast`", function () {
  it("uses the date cast for dates from another realm", function () {
    const localDate = new Date("2026-03-01T00:30:00+02:00");
    const otherDate = runInNewContext('new Date("2026-03-01T00:30:00+02:00")');
    stringifySync([[otherDate]]).should.eql(stringifySync([[localDate]]));
  });

  it("preserves frozen options in the sync API", function () {
    const string = (value: string) => value.toUpperCase();
    const cast = { string };
    Object.freeze(cast);
    for (let i = 0; i < 2; i++) {
      stringifySync([["value", 42]], { cast }).should.equal("VALUE,42\n");
    }
    cast.should.eql({ string });
  });

  describe("default", function () {
    it("default BigInt formatter", function (next) {
      stringify(
        [
          {
            value: BigInt(9007199254740991),
          },
        ],
        (err, data) => {
          if (!err) data.should.eql("9007199254740991\n");
          next(err);
        },
      );
    });
  });

  describe("udf", function () {
    it("catch error", function (next) {
      stringify(
        [
          {
            value: true,
          },
        ],
        {
          cast: {
            boolean: () => {
              throw Error("Catchme");
            },
          },
        },
        (err) => {
          if (!err) return next(Error("Invalid assessment"));
          err.message.should.eql("Catchme");
          next();
        },
      );
    });

    it("return null", function (next) {
      stringify(
        [
          { a: true, b: true },
          { a: false, b: true },
          { a: true, b: false },
          { a: false, b: false },
        ],
        { cast: { boolean: (value) => (value ? "1" : null) } },
        (err, data) => {
          if (err) return next(err);
          data.trim().should.eql("1,1\n,1\n1,\n,");
          next();
        },
      );
    });
  });

  describe("context", function () {
    it("expose the expected properties", function (next) {
      stringify(
        [["a"]],
        {
          cast: {
            string: (value, context) => {
              Object.keys(context)
                .sort()
                .should.eql(["column", "header", "index", "records"]);
              return "";
            },
          },
        },
        next,
      );
    });

    it("index and column on array", function (next) {
      stringify(
        [[true, false]],
        {
          cast: {
            boolean: (value, context) => {
              if (context.column == null) throw Error("Invalid assessment");
              if (value) {
                context.index.should.equal(0);
                context.column.should.equal(0);
                return "yes";
              } else {
                context.index.should.equal(1);
                context.column.should.equal(1);
                return "no";
              }
            },
          },
        },
        (err, data) => {
          if (!err) data.trim().should.eql("yes,no");
          next(err);
        },
      );
    });

    it("index and column on object", function (next) {
      stringify(
        [
          {
            is_true: true,
            is_false: false,
          },
        ],
        {
          cast: {
            boolean: (value, context) => {
              if (!context.column) throw Error("Invalid assessment");
              if (value) {
                context.index.should.equal(0);
                context.column.should.equal("is_true");
                return "yes";
              } else {
                context.index.should.equal(1);
                context.column.should.equal("is_false");
                return "no";
              }
            },
          },
        },
        (err, data) => {
          if (!err) data.trim().should.eql("yes,no");
          next(err);
        },
      );
    });

    it("exposes the column key when casting headers with the same label", function () {
      const data = stringifySync(
        [{ billing: { city: "Paris" }, shipping: { city: "Lyon" } }],
        {
          header: true,
          columns: [
            { key: "shipping.city", header: "City" },
            { key: "billing.city", header: "City" },
          ],
          cast: {
            string: (value, context) =>
              context.header && context.column === "shipping.city"
                ? `Shipping ${value}`
                : value,
          },
        },
      );
      data.should.eql("Shipping City,City\nLyon,Paris\n");
    });

    for (const eof of [true, false]) {
      it(`header with eof ${eof}`, function (next) {
        stringify(
          [["value 1"], ["value 2"]],
          {
            header: true,
            columns: ["header"],
            eof,
            cast: {
              string: (value, context) => `${value} | ${context.header}`,
            },
          },
          (err, data) => {
            if (!err)
              data.should.eql(
                "header | true\nvalue 1 | false\nvalue 2 | false" +
                  (eof ? "\n" : ""),
              );
            next(err);
          },
        );
      });
    }
  });

  describe("option header", function () {
    it("records with header and columns as array", function (next) {
      stringify(
        [["value 1"], ["value 2"]],
        {
          header: true,
          columns: ["header"],
          cast: {
            string: (value, context) => `${context.records}`,
          },
        },
        (err, data) => {
          if (!err) data.trim().should.eql("0\n0\n1");
          next(err);
        },
      );
    });

    it("records without header", function (next) {
      stringify(
        [["record 1"], ["record 2"]],
        {
          cast: {
            string: (value, context) => `${context.records}`,
          },
        },
        (err, data) => {
          if (!err) data.trim().should.eql("0\n1");
          next(err);
        },
      );
    });
  });

  describe("info object", function () {
    it("accept string, null and undefined values in cast options", function (next) {
      stringify(
        [["empty", "null", "undefined", "text"]],
        {
          cast: {
            string: (value, context) => ({
              value: ["", null, undefined, "text"][context.index],
            }),
          },
        },
        (err, data) => {
          if (err) return next(err);
          data.should.eql(",,,text\n");
          next();
        },
      );
    });

    it("preserves a reused cast result", function (next) {
      const result = { value: "shared", quoted: true };
      stringify(
        [["first", "second"]],
        { cast: { string: () => result } },
        (err, output) => {
          if (err) return next(err);
          output.should.eql('"shared","shared"\n');
          result.should.eql({ value: "shared", quoted: true });
          next();
        },
      );
    });

    it("accepts a frozen cast result", function (next) {
      const result = Object.freeze({ value: "frozen", quoted: true });
      stringify(
        [["input"]],
        { cast: { string: () => result } },
        (err, output) => {
          if (err) return next(err);
          output.should.eql('"frozen"\n');
          next();
        },
      );
    });

    it("modify escape", function (next) {
      stringify(
        [['record " 1'], ['record " 2'], ['record " 3']],
        {
          eof: false,
          escape: "#",
          cast: {
            string: (value, context) => {
              if (context.records === 2) return value;
              return {
                value: value,
                escape: ["\\", '"'][context.records],
              };
            },
          },
        },
        (err, data) => {
          data.should.eql(dedent`
            "record \" 1"
            "record "" 2"
            "record #" 3"
          `);
          next(err);
        },
      );
    });
  });
});
