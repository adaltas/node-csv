import "should";
import { generate } from "../lib/index.js";
import { generate as generateSync } from "../lib/sync.js";

describe("Option `eof`", function () {
  it("default to trailing newline character if true", function (next) {
    generate(
      {
        eof: true,
        length: 10,
        encoding: "ascii",
      },
      (err, data) => {
        if (!err) {
          data.split("\n")[10].should.eql("");
        }
        next(err);
      },
    );
  });

  it("accept any string", function (next) {
    generate(
      {
        eof: "abcd",
        length: 10,
        encoding: "ascii",
      },
      (err, data) => {
        if (!err) {
          data.split("abcd")[1].should.eql("");
        }
        next(err);
      },
    );
  });

  it("is written when the last record fills the chunk, sync API", function () {
    for (const highWaterMark of [1, 5, 10, 11, 1000]) {
      generateSync({
        columns: [() => "abcdefghij"],
        length: 3,
        eof: true,
        highWaterMark,
      }).should.eql("abcdefghij\nabcdefghij\nabcdefghij\n");
    }
  });

  it("is written when the last record fills the chunk, stream API", function (next) {
    generate(
      {
        columns: [() => "abcdefghij"],
        length: 3,
        eof: true,
        highWaterMark: 5,
        encoding: "ascii",
      },
      (err, data) => {
        if (!err) {
          data.should.eql("abcdefghij\nabcdefghij\nabcdefghij\n");
        }
        next(err);
      },
    );
  });
});
