import "should";
import { parse as parseStream } from "../lib/stream.js";
import { CsvError } from "../lib/index.js";

describe("API Web Stream", function () {
  describe("stream/web/TransformStream", function () {
    it("simple parse", async function () {
      const stream = parseStream();
      const writer = stream.writable.getWriter();
      const reader = stream.readable.getReader();
      await writer.write(Buffer.from("A,B,C\nD,E,F"));
      await writer.close();
      await reader.read().should.finally.eql({
        done: false,
        value: ["A", "B", "C"],
      });
      await reader.read().should.finally.eql({
        done: false,
        value: ["D", "E", "F"],
      });
      await reader.read().should.finally.eql({
        done: true,
        value: undefined,
      });
    });

    const parseChunks = async (chunks: string[], options = {}) => {
      const source = new ReadableStream<string>({
        start(controller) {
          chunks.forEach((chunk) => controller.enqueue(chunk));
          controller.close();
        },
      });
      const records = [];
      for await (const record of source.pipeThrough(parseStream(options))) {
        records.push(record);
      }
      return records;
    };

    it("parse string chunks", async function () {
      await parseChunks(["a,b\n1", "", ",é\n"]).should.finally.eql([
        ["a", "b"],
        ["1", "é"],
      ]);
    });

    it("parse string chunks with the encoding option", async function () {
      await parseChunks(["a,é\n"], {
        encoding: "utf16le",
      }).should.finally.eql([["a", "é"]]);
    });

    it("cat error parse", async function () {
      const stream = parseStream();
      const writer = stream.writable.getWriter();
      try {
        await writer.write(Buffer.from("A,B,C\nD,E"));
        await writer.close();
        throw Error("Shall not be called");
      } catch (err) {
        if (!(err instanceof CsvError)) {
          throw Error("Invalid error type", { cause: err });
        }
        err.code.should.eql("CSV_RECORD_INCONSISTENT_FIELDS_LENGTH");
      }
    });
  });
});
