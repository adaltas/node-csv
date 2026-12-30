import "should";
import { spawnSync } from "child_process";
import { once } from "events";
import { generate } from "../lib/index.js";
import { Writable } from "stream";
import { setImmediate as nextTurn, setTimeout as delay } from "timers/promises";

describe("api end", function () {
  it("cancels a scheduled read when the generator ends", async function () {
    let calls = 0;
    const errors = [];
    const generator = generate({
      autoDestroy: false,
      length: 1,
      columns: [
        () => {
          calls++;
          return "value";
        },
      ],
    });
    generator.on("error", (err) => errors.push(err.code));
    generator.read(0);
    const ended = once(generator, "end");
    generator.end();
    generator.resume();
    await ended;
    await nextTurn();
    [calls, errors].should.eql([0, []]);
  });

  it("discards a pending delayed chunk when the generator ends", async function () {
    let notifyCreated;
    const created = new Promise((resolve) => {
      notifyCreated = resolve;
    });
    const errors = [];
    const generator = generate({
      autoDestroy: false,
      length: 1,
      sleep: 1,
      columns: [
        () => {
          notifyCreated();
          return "value";
        },
      ],
    });
    generator.on("error", (err) => errors.push(err.code));
    generator.resume();
    await created;
    const ended = once(generator, "end");
    generator.end();
    await ended;
    await delay(10);
    [generator.state.count_written, errors].should.eql([0, []]);
  });

  it("stops later columns and records when a column ends the generator", async function () {
    let firstCalls = 0;
    let laterCalls = 0;
    const generator = generate({
      objectMode: true,
      length: 20000,
      columns: [
        () => {
          if (++firstCalls === 1) generator.end();
          return "";
        },
        () => {
          laterCalls++;
          return "";
        },
      ],
    });
    generator.resume();
    await once(generator, "end");
    [firstCalls, laterCalls].should.eql([1, 0]);
  });

  it("discards the unfinished record before validating a column that ended generation", async function () {
    const generator = generate({
      length: 1,
      columns: [() => generator.end()],
    });
    generator.resume();
    await once(generator, "end");
  });

  for (const [length, flush] of [
    [2, "at EOF"],
    [10, "at the high-water mark"],
  ]) {
    it(`stops flushing object records ${flush} when a data handler ends the generator`, async function () {
      const generator = generate({
        autoDestroy: false,
        objectMode: true,
        highWaterMark: 3,
        length,
        columns: [() => "a"],
      });
      let pushAttempts = 0;
      const push = generator.__push;
      generator.__push = function (record) {
        pushAttempts++;
        push.call(this, record);
      };
      const records = [];
      generator.on("data", (record) => {
        records.push(record);
        generator.end();
      });
      await once(generator, "end");
      [records, pushAttempts].should.eql([[["a"]], 1]);
    });
  }

  it("lets the process exit after ending a generator with a long pending delay", function () {
    const script = `
      import { once } from "events";
      import { generate } from "./lib/index.js";
      let notifyCreated;
      const created = new Promise((resolve) => { notifyCreated = resolve; });
      const generator = generate({
        length: 1,
        sleep: 60000,
        columns: [() => { notifyCreated(); return "value"; }],
      });
      generator.resume();
      await created;
      const ended = once(generator, "end");
      generator.end();
      await ended;
      console.log("ended");
    `;
    const child = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", script],
      { cwd: new URL("..", import.meta.url), encoding: "utf8", timeout: 4000 },
    );
    [child.stdout.trim(), child.error?.code, child.status].should.eql([
      "ended",
      undefined,
      0,
    ]);
  });

  it("no chunk generated after end", function (next) {
    let count = 0;
    let end;
    const generator = generate();
    generator.on("readable", () => {
      while (generator.read()) {
        if (end) {
          generator.emit("error", Error("Record emitted after end"));
        }
        if (count++ === 5) {
          end = true;
          generator.end();
        }
      }
    });
    generator.on("error", next);
    generator.on("end", next);
  });

  it("no record generated after end", function (next) {
    let count = 0;
    let end;
    const generator = generate({ objectMode: true });
    generator.on("readable", () => {
      while (generator.read()) {
        if (end) {
          generator.emit("error", Error("Record emitted after end"));
        }
        if (count++ === 5) {
          end = true;
          generator.end();
        }
      }
    });
    generator.on("error", next);
    generator.on("end", next);
  });

  it("sync read text", function (next) {
    const myReadable = new Writable({
      objectMode: true,
      write: (chunk, encoding, callback) => {
        callback();
      },
    });
    const generator = generate({
      length: 2,
      objectMode: true,
      highWaterMark: 10,
      columns: [() => "value"],
    });
    generator.pipe(myReadable).on("finish", () => {
      setTimeout(next, 1000);
    });
  });
});
