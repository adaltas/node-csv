import "should";
import { generate } from "../lib/sync.js";

describe("api sync", function () {
  it("throw error if options isn't provided", function () {
    (() => generate()).should.throw(
      "Invalid Argument: options must be an object or an integer",
    );
    (() => generate(3.14)).should.throw(
      "Invalid Argument: options must be an object or an integer",
    );
  });

  it("throw error if length isn't provided", function () {
    (() => generate({})).should.throw(
      "Invalid Argument: length is not defined",
    );
  });

  it("accept length as an integer", function () {
    const data = generate(1000);
    data.split(/\n/).length.should.eql(1000);
  });

  it("accept length as a string integer", function () {
    const data = generate("1000");
    data.split(/\n/).length.should.eql(1000);
  });

  it("does not replace the caller's column names with generator functions", function () {
    const columns = ["bool"];
    generate({ columns, length: 1 });
    columns.should.eql(["bool"]);
  });

  it("accepts frozen column definitions", function () {
    const columns = Object.freeze(["bool"]);
    generate({ columns, length: 1 }).should.match(/^[01]$/);
  });

  it("accepts frozen options with legacy aliases", function () {
    const options = Object.freeze({
      columns: [({ options }) => options.highWaterMark.toString()],
      length: 1,
      object_mode: true,
      high_water_mark: 2,
      objectMode: false,
      highWaterMark: 4,
    });
    generate(options).should.eql([["2"]]);
  });

  it("honors objectMode", function () {
    const data = generate({ length: 1000, objectMode: true });
    data.length.should.eql(1000);
  });
});
