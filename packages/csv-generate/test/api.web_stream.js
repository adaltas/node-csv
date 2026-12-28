import "should";
import { generate as generateStream } from "../lib/stream.js";
import { generate as generateClassic } from "../lib/index.js";

describe("api stream", function () {
  it.skip("perf classic", async function () {
    console.time("classic");
    const generator = generateClassic({
      objectMode: true,
      length: 10000000,
    });
    for await (const record of generator) {
      record;
      continue;
    }
    console.timeEnd("classic");
  });

  it.skip("perf stream", async function () {
    console.time("stream");
    const generator = generateStream({
      objectMode: true,
      length: 10000000,
    });
    const reader = generator.getReader();
    while (true) {
      const { done } = await reader.read();
      if (done) break;
    }
    console.timeEnd("stream");
  });

  it("perf stream with iterator", async function () {
    const generator = generateStream({
      objectMode: true,
      length: 10,
    });
    const records = [];
    for await (const record of generator) {
      records.push(record);
    }
    records.length.should.eql(10);
  });

  it("preserves object-mode field values", async function () {
    const generator = generateStream({
      objectMode: true,
      columns: [() => "Alice", () => "007", () => 300],
      length: 2,
    });
    const records = [];
    const reader = generator.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      records.push(value);
    }
    records.should.eql([
      ["Alice", "007", 300],
      ["Alice", "007", 300],
    ]);
  });

  it("emits CSV buffers in text mode", async function () {
    const chunks = [];
    for await (const chunk of generateStream({
      columns: [() => "Alice", () => "007"],
      length: 2,
    })) {
      Buffer.isBuffer(chunk).should.be.true();
      chunks.push(chunk);
    }
    Buffer.concat(chunks).toString().should.eql("Alice,007\nAlice,007");
  });
});
