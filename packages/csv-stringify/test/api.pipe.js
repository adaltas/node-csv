import "should";
import fs from "fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generate } from "csv-generate";
import { stringify } from "../lib/index.js";

describe("API pipe", function () {
  let dir;

  before(function () {
    dir = fs.mkdtempSync(join(tmpdir(), "csv-stringify-"));
  });

  after(function () {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  it("pipe from source to destination", function (next) {
    const generator = generate({
      length: 2,
      objectMode: true,
      seed: 1,
      columns: 2,
    });
    const stringifier = stringify({ eof: false });
    const output = join(dir, "source.out");
    const ws = fs.createWriteStream(output);
    generator
      .pipe(stringifier)
      .pipe(ws)
      .on("finish", () => {
        fs.readFile(output, "ascii", (err, data) => {
          if (err) return next(err);
          data.should.eql("OMH,ONKCHhJmjadoA\nD,GeACHiN");
          next();
        });
      });
  });

  it("pipe to destination", function (next) {
    generate(
      { length: 1000, objectMode: true, seed: 1, columns: 2 },
      (err, data) => {
        const stringifier = stringify({ eof: false });
        const output = join(dir, "destination.out");
        const ws = fs.createWriteStream(output);
        stringifier.pipe(ws);
        for (const row of data) {
          stringifier.write(row);
        }
        stringifier.end();
        ws.on("finish", () => {
          fs.readFile(output, "ascii", (err, data) => {
            if (!err) {
              data.split("\n").length.should.eql(1000);
            }
            next(err);
          });
        });
      },
    );
  });

  it("pipe from source", function (next) {
    let data = "";
    const generator = generate({
      length: 2,
      objectMode: true,
      seed: 1,
      columns: 2,
    });
    const stringifier = generator.pipe(stringify({ eof: false }));
    stringifier.on("readable", () => {
      let d;
      while ((d = stringifier.read())) {
        data += d;
      }
    });
    stringifier.on("finish", () => {
      data.should.eql("OMH,ONKCHhJmjadoA\nD,GeACHiN");
      next();
    });
  });
});
