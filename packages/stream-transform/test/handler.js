import "should";
import assert from "node:assert/strict";
import { transform } from "../lib/index.js";

describe("handler", function () {
  for (const [mode, handler] of [
    ["callback", ([err], done) => setImmediate(done, err)],
    ["promise", ([err]) => Promise.reject(err)],
    [
      "sync",
      ([err]) => {
        throw err;
      },
    ],
  ]) {
    it(`passes a ${mode} failure to the pending write callback`, async function () {
      const failure = new Error("invalid record");
      const transformer = transform({ parallel: 1 }, handler);
      const writes = [];
      const errors = [];
      const closed = new Promise((resolve) => transformer.on("close", resolve));
      transformer.on("error", (err) => errors.push(err));
      transformer.write([failure], (err) => writes.push(err));
      transformer.end();
      await closed;
      assert.equal(writes.length, 1);
      assert.equal(writes[0], failure);
      assert.equal(errors.length, 1);
      assert.equal(errors[0], failure);
    });
  }

  it("context sync", function (next) {
    const transformer = transform(
      [
        ["a", "b", "c"],
        ["1", "2", "3"],
      ],
      function (record) {
        transformer.should.eql(this);
        return record;
      },
      next,
    );
  });

  it("context async", function (next) {
    const transformer = transform(
      [
        ["a", "b", "c"],
        ["1", "2", "3"],
      ],
      function (record, callback) {
        transformer.should.eql(this);
        callback(null, record);
      },
      next,
    );
  });
});
