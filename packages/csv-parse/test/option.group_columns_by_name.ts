import "should";
import { parse } from "../lib/index.js";

describe("Option `group_columns_by_name`", function () {
  it("require columns to be active", function () {
    (() => {
      parse("", { group_columns_by_name: true });
    }).should.throw({
      code: "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
      message:
        "Invalid option group_columns_by_name: the `columns` mode must be activated.",
    });
  });

  it("when false", function (next) {
    parse(
      "FIELD_1,FIELD_1\nABC,DEF\nGHI,JKL",
      {
        columns: true,
        group_columns_by_name: false,
      },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([{ FIELD_1: "DEF" }, { FIELD_1: "JKL" }]);
        next();
      },
    );
  });

  it("when true", function (next) {
    parse(
      "FIELD_1,FIELD_1\nABC,DEF\nGHI,JKL",
      {
        columns: true,
        group_columns_by_name: true,
      },
      (err, records) => {
        if (err) return next(err);
        records.should.eql([
          { FIELD_1: ["ABC", "DEF"] },
          { FIELD_1: ["GHI", "JKL"] },
        ]);
        next();
      },
    );
  });

it("when true with many duplicate columns", function (next) {
    const count = 10000;
    const header = Array(count).fill("FIELD_1").join(",");
    const row = Array.from({ length: count }, (_, i) => `${i}`).join(",");
    parse(
      `${header}\n${row}`,
      {
        columns: true,
        group_columns_by_name: true,
      },
      (err, records) => {
        if (err) return next(err);
        (records as any[]).length.should.eql(1);
        (records as any[])[0].FIELD_1.length.should.eql(count);
        (records as any[])[0].FIELD_1[0].should.eql("0");
        (records as any[])[0].FIELD_1[count - 1].should.eql(`${count - 1}`);
        next();
      },
    );
  });
});
