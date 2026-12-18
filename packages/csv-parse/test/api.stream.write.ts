import "should";
import { parse } from "../lib/index.js";

describe("API write", function () {
  for (const delimiter_auto of [false, true]) {
    it(`respects backpressure within a chunk (delimiter_auto: ${delimiter_auto})`, async function () {
      // With automatic delimiter detection this small input is parsed during flush.
      const parser = parse({ readableHighWaterMark: 1, delimiter_auto });
      parser.end("a,1\r\nb,2\r\nc,3\r\nd,4");
      await new Promise<void>((resolve) => setImmediate(resolve));
      parser.readableLength.should.eql(1);
      const records = [];
      for await (const record of parser) {
        records.push(record);
      }
      records.should.eql([
        ["a", "1"],
        ["b", "2"],
        ["c", "3"],
        ["d", "4"],
      ]);
    });
  }

  it("settles a paused write when iteration stops early", async function () {
    const parser = parse({ readableHighWaterMark: 1 });
    const written = new Promise<Error | null | undefined>((resolve) => {
      parser.write("a\nb\nc\nd\ne\n", (err) => resolve(err));
    });
    for await (const record of parser) {
      record.should.eql(["a"]);
      break;
    }
    (await written)!.should.be.an.Error();
  });

  it("settles a write waiting for the last record on destroy", async function () {
    const parser = parse({ to: 1 });
    const written = new Promise<Error | null | undefined>((resolve) => {
      parser.write("a\nb\nc\n", (err) => resolve(err));
    });
    parser.destroy();
    (await written)!.should.be.an.Error();
  });

  it("preserves records and counters across a split CRLF after a pause", async function () {
    async function read(readableHighWaterMark?: number) {
      const parser = parse({
        columns: true,
        info: true,
        raw: true,
        readableHighWaterMark,
      });
      parser.write("name,id\r\na,1\r\nb,2\r\nc,3\r");
      parser.end("\nd,4\r\ne,5");
      const records = [];
      for await (const record of parser) {
        records.push(record);
        if (readableHighWaterMark === 1)
          parser.readableLength.should.be.belowOrEqual(1);
      }
      parser.info.records.should.eql(5);
      return { records, info: parser.info };
    }
    (await read(1)).should.eql(await read());
  });

  it("string randomly splited", function (next) {
    const records: string[] = [];
    const parser = parse();
    parser.on("readable", () => {
      let d;
      while ((d = parser.read())) {
        records.push(d);
      }
    });
    parser.on("end", () => {
      records.should.eql([
        ["Test 0", "0", '"'],
        ["Test 1", "1", '"'],
        ["Test 2", "2", '"'],
        ["Test 3", "3", '"'],
        ["Test 4", "4", '"'],
        ["Test 5", "5", '"'],
        ["Test 6", "6", '"'],
        ["Test 7", "7", '"'],
        ["Test 8", "8", '"'],
        ["Test 9", "9", '"'],
      ]);
      next();
    });
    let buffer = "";
    for (let i = 0; i < 10; i++) {
      buffer += "".concat(`Test ${i}`, ",", `${i}`, ",", '""""', "\n");
      if (buffer.length > 250) {
        parser.write(buffer.substring(0, 250));
        buffer = buffer.substring(250);
      }
    }
    parser.write(buffer);
    parser.end();
  });

  it("throw error if not writable", function (next) {
    const parser = parse();
    parser.on("error", (err) => {
      err.message.should.eql("write after end");
      next();
    });
    parser.write("abc,123");
    parser.end();
    parser.write("def,456");
  });

  it("support multi-bytes utf8 encoded characters", function (next) {
    const parser = parse((err, records) => {
      records[0][0].should.eql("€");
      next();
    });
    parser.write(Buffer.from([0xe2]));
    parser.write(Buffer.from([0x82]));
    parser.write(Buffer.from([0xac]));
    parser.end();
  });
});
