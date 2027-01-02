import pad from "pad";
import "should";
import { once } from "node:events";
import { generate } from "csv-generate";
import { transform } from "../lib/index.js";

const letters = (number) => {
  let text = `${number}`;
  text = `${pad(3, text, "0")}`;
  text = [...text].map((c) => 65 - 49 + 1 + c.charCodeAt(0));
  return String.fromCharCode(...text);
};

describe("option.parallel", function () {
  for (const mode of ["callback", "promise"]) {
    it(`reuses the first available slot with a ${mode} handler`, async function () {
      const pending = [];
      const output = [];
      const handler =
        mode === "callback"
          ? (record, done) => pending.push(() => done(null, record))
          : (record) =>
              new Promise((resolve) => pending.push(() => resolve(record)));
      const transformer = transform({ parallel: 2 }, handler);
      transformer.on("data", (record) => output.push(record));
      const end = once(transformer, "end");
      transformer.write("first");
      transformer.write("slow");
      transformer.write("third");
      transformer.end("fourth");
      pending.length.should.eql(2);

      // Keep the second handler busy while the other slot processes the queue.
      pending[0]();
      await Promise.resolve();
      pending.length.should.eql(3);
      pending[2]();
      await Promise.resolve();
      pending.length.should.eql(4);
      pending[3]();
      await Promise.resolve();
      transformer.state.running.should.eql(1);
      pending[1]();
      await end;
      output.should.eql(["first", "third", "fourth", "slow"]);
      transformer.state.running.should.eql(0);
    });
  }

  it("waits for the reader when the output buffer is full", async function () {
    const pending = [];
    const transformer = transform(
      { parallel: 2, highWaterMark: 1 },
      (record, done) => pending.push(() => done(null, record)),
    );
    transformer.write("first");
    transformer.write("second");
    transformer.write("third");
    pending[0]();
    pending[1]();
    pending.length.should.eql(2);

    const output = [];
    const end = once(transformer, "end");
    transformer.on("data", (record) => output.push(record));
    await once(transformer, "data");
    transformer.end();
    pending[2]();
    await end;
    output.should.eql(["first", "second", "third"]);
  });

  it("respect running", function (next) {
    this.timeout(0);
    let data = [];
    let count = 0;
    let running = 0;
    const generator = generate({
      length: 1000,
      objectMode: true,
      highWaterMark: 40,
      headers: 2,
      seed: 1,
      columns: [
        (g) => letters(pad(3, g.state.count_created, "0")),
        (g) => pad(3, g.state.count_created - 1, "0"),
      ],
    });
    const transformer = generator.pipe(
      transform(
        (record, next) => {
          count++;
          record[1] = letters(count - 1);
          running++;
          running.should.be.below(6);
          setTimeout(
            () => {
              running--;
              next(null, `${record[0]},${record[1]}`);
            },
            1 + Math.ceil(count % 5),
          );
        },
        { parallel: 5 },
      ),
    );
    transformer.on("readable", () => {
      let d;
      while ((d = transformer.read())) {
        data.push(d);
      }
    });
    transformer.on("error", next);
    transformer.on("finish", () => {
      data.sort();
      data = data.slice(0, 8);
      data.should.eql([
        "AAA,AAA",
        "AAB,AAB",
        "AAC,AAC",
        "AAD,AAD",
        "AAE,AAE",
        "AAF,AAF",
        "AAG,AAG",
        "AAH,AAH",
      ]);
      next();
    });
  });
});
