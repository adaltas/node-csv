import should from "should";
import { parse, normalize_options } from "../lib/index.js";
import { parse as parse_sync } from "../lib/sync.js";

describe("Option `delimiter_auto`", function () {
  it("validation", function () {
    parse("", { delimiter_auto: true }, () => {});
    parse("", { delimiter_auto: false }, () => {});
  });

  it("default to false", function () {
    const options = normalize_options({});
    options.delimiter_auto.should.eql(false);
    options.delimiter.should.eql([Buffer.from(",")]);
  });

  it("set delimiter to empty array when true", function () {
    const options = normalize_options({ delimiter_auto: true });
    options.delimiter_auto.should.match({
      preferred: (it: object) => it.should.be.an.Object(),
      score: (it: () => void) => it.should.be.a.Function(),
    });
    should(options.delimiter).eql([]);
  });

  it("sync empty", function () {
    parse_sync("", {
      delimiter_auto: true,
    }).should.eql([]);
  });

  it("sync small", function () {
    parse_sync("a.b,c.d\ne,f.g.h", {
      delimiter_auto: true,
    }).should.eql([
      ["a", "b,c", "d"],
      ["e,f", "g", "h"],
    ]);
  });

  it("counts rows without a candidate regardless of their position", function () {
    parse_sync("a,b,c;1\nd;2", { delimiter_auto: true }).should.eql([
      ["a,b,c", "1"],
      ["d", "2"],
    ]);
    parse_sync("d;2\na,b,c;1", { delimiter_auto: true }).should.eql([
      ["d", "2"],
      ["a,b,c", "1"],
    ]);
  });

  it("includes zero counts in the per-line scoring data", function () {
    let scored = false;
    parse_sync("a;1\nb😀c;2\nd;3\ne😀f;4", {
      delimiter_auto: {
        score: (info) => {
          if (info.char_code === "😀".codePointAt(0)) {
            scored = true;
            info.lines.should.eql([0, 1, 0, 1]);
            info.std.should.eql(0.5);
          }
          return info.char_code === ";".charCodeAt(0) ? 1 : 0;
        },
      },
    });
    scored.should.be.true();
  });

  it("sync custom score", function () {
    // The default score elects `;` because it is more preferred than `:`
    parse_sync("a:b;c\nd:e;f", {
      delimiter_auto: true,
    }).should.eql([
      ["a:b", "c"],
      ["d:e", "f"],
    ]);
    // A custom score receives the candidate info and the normalized options
    const char_codes: number[] = [];
    parse_sync("a:b;c\nd:e;f", {
      delimiter_auto: {
        score: (info, options) => {
          char_codes.push(info.char_code);
          return info.char_code === ":".charCodeAt(0)
            ? 100
            : (info.total - info.std) *
                (options.preferred[info.char_code] || 1);
        },
      },
    }).should.eql([
      ["a", "b;c"],
      ["d", "e;f"],
    ]);
    char_codes.should.eql([..."a:b;cdef"].map((c) => c.charCodeAt(0)));
  });

  it("stream empty", function (next) {
    const parser = parse({ delimiter_auto: true }, (err, data) => {
      if (err) return next(err);
      data.should.eql([]);
      next();
    });
    parser.end();
  });

  it("stream smaller than size", function (next) {
    let content = "";
    for (let i = 0; i < 10; i++) {
      content += i + ":abc:def:hij:klm:nop:qrs:tuv:wxyz" + "\n";
    }
    // Size is greater than the max discovery size
    const options = normalize_options({ delimiter_auto: true });
    content.length.should.be.lessThan(options.delimiter_auto.size);
    // Data parsing
    const parser = parse({ delimiter_auto: true }, (err, data) => {
      if (err) return next(err);
      data
        .map((r) => r.join(":"))
        .join("\n")
        .should.eql(content.trim());
      next();
    });
    // Data writing
    for (let i = 0; i < content.length; i++) {
      parser.write(content.slice(i, i + 1));
    }
    parser.end();
  });

  it("stream greater than size small version", function (next) {
    let content = "";
    for (let i = 0; i < 3; i++) {
      content += i + ":abc:def:hij" + "\n";
    }
    // Size is greater than the max discovery size
    const options = normalize_options({ delimiter_auto: { size: 20 } });
    content.length.should.be.greaterThan(options.delimiter_auto.size);
    // Data parsing
    const parser = parse({ delimiter_auto: { size: 20 } }, (err, data) => {
      if (err) return next(err);
      data
        .map((r) => r.join(":"))
        .join("\n")
        .should.eql(content.trim());
      next();
    });
    // Data writing
    for (let i = 0; i < content.length; i++) {
      parser.write(content.slice(i, i + 1));
    }
    parser.end();
  });

  it("stream greater than size large version", function (next) {
    let content = "";
    for (let i = 0; i < 100; i++) {
      content += i + ":abc:def:hij:klm:nop:qrs:tuv:wxyz" + "\n";
    }
    // Size is greater than the max discovery size
    const options = normalize_options({ delimiter_auto: true });
    content.length.should.be.greaterThan(options.delimiter_auto.size);
    // Data parsing
    const parser = parse({ delimiter_auto: true }, (err, data) => {
      if (err) return next(err);
      data
        .map((r) => r.join(":"))
        .join("\n")
        .should.eql(content.trim());
      next();
    });
    // Data writing
    for (let i = 0; i < content.length; i++) {
      parser.write(content.slice(i, i + 1));
    }
    parser.end();
  });
});
