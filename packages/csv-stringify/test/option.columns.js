import "should";
import { stringify } from "../lib/index.js";
import { stringify as stringifySync } from "../lib/sync.js";

describe("Option `columns`", function () {
  describe("definition", function () {
    it("defaults the header of a frozen column to its key", function () {
      const columns = [Object.freeze({ key: "city" })];
      stringifySync([{ city: "Nanjing" }], {
        columns,
        header: true,
      }).should.eql("city\nNanjing\n");
    });

    it("does not persist default headers across calls", function () {
      const column = { key: "city" };
      const options = { columns: [column], header: true };
      const records = [{ city: "Nanjing", country: "China" }];
      stringifySync(records, options).should.eql("city\nNanjing\n");
      column.should.eql({ key: "city" });
      column.key = "country";
      stringifySync(records, options).should.eql("country\nChina\n");
    });

    it("validates option types", function () {
      (() => {
        stringify([], { columns: true }, () => {});
      }).should.throw('Invalid option "columns": expect an array or an object');
      (() => {
        stringify([], { columns: false }, () => {});
      }).should.throw('Invalid option "columns": expect an array or an object');
      (() => {
        stringify([], { columns: "" }, () => {});
      }).should.throw('Invalid option "columns": expect an array or an object');
      (() => {
        stringify([], { columns: () => {} }, () => {});
      }).should.throw('Invalid option "columns": expect an array or an object');
    });

    it("validates column definition", function () {
      (() => {
        stringify(
          [],
          {
            columns: [
              {
                key_does_not_exists: "yes",
              },
            ],
          },
          () => {},
        );
      }).should.throw('Invalid column definition: property "key" is required');
      (() => {
        stringify(
          [],
          {
            columns: [true],
          },
          () => {},
        );
      }).should.throw(
        "Invalid column definition: expect a string or an object",
      );
    });
  });
});
