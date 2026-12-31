import "should";
import { Transformer } from "../lib/index.js";

describe("api.types.constructor", function () {
  it("accepts a synchronous handler with inferred record types", async function () {
    const transformer: Transformer = new Transformer(
      { parallel: 1 },
      (record: string) => record.toUpperCase(),
    );
    transformer.end("hello");
    const records = [];
    for await (const record of transformer) {
      records.push(record);
    }
    records.should.eql(["HELLO"]);
    transformer.options.should.have.property("parallel", 1);
  });

  it("preserves construction with a transform option", async function () {
    const transformer = new Transformer({
      transform(record, _, callback) {
        callback(null, record.toUpperCase());
      },
    });
    transformer.end("hello");
    const records = [];
    for await (const record of transformer) {
      records.push(record);
    }
    records.should.eql(["HELLO"]);
  });

  it("accepts a promise handler", async function () {
    const transformer = new Transformer({}, async (record: string) =>
      record.toUpperCase(),
    );
    transformer.end("hello");
    const records = [];
    for await (const record of transformer) {
      records.push(record);
    }
    records.should.eql(["HELLO"]);
  });

  it("accepts a callback handler with params", async function () {
    const transformer = new Transformer(
      { params: "!" },
      (record: string, callback, params) => {
        callback(null, record.toUpperCase() + params);
      },
    );
    transformer.end("hello");
    const records = [];
    for await (const record of transformer) {
      records.push(record);
    }
    records.should.eql(["HELLO!"]);
  });

  it("accepts undefined options to use the runtime defaults", async function () {
    const transformer = new Transformer(undefined, (record: string) => record);
    transformer.end("hello");
    const records = [];
    for await (const record of transformer) {
      records.push(record);
    }
    records.should.eql(["hello"]);
    transformer.options.should.have.property("parallel", 100);
  });
});
