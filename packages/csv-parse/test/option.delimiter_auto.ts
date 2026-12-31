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

  it("with a utf8 BOM", function () {
    parse_sync("\ufeffa;b\n1;2", {
      bom: true,
      delimiter_auto: true,
    }).should.eql([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("with a utf16le BOM", function () {
    parse_sync(Buffer.from("\ufeffa;b\n1;2", "utf16le"), {
      bom: true,
      delimiter_auto: true,
    }).should.eql([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("with only a BOM", function () {
    parse_sync("\ufeff", {
      bom: true,
      delimiter_auto: true,
    }).should.eql([]);
  });

  it("with the option `encoding`", function () {
    parse_sync(Buffer.from("a;b\n1;2", "utf16le"), {
      delimiter_auto: true,
      encoding: "utf16le",
    }).should.eql([
      ["a", "b"],
      ["1", "2"],
    ]);
    // In latin1, `§` is a single byte which is not valid in utf8
    parse_sync(Buffer.from("a§b\n1§2", "latin1"), {
      delimiter_auto: true,
      encoding: "latin1",
    }).should.eql([
      ["a", "b"],
      ["1", "2"],
    ]);
    parse_sync("a;b", {
      delimiter_auto: true,
      encoding: null,
    }).should.eql([[Buffer.from("a"), Buffer.from("b")]]);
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

  for (const [encoding, size] of [
    ["utf8", 3],
    ["utf8", 2048],
    ["utf16le", 8],
    ["utf16le", 2048],
  ] as const) {
    it(`stream with a ${encoding} BOM and size ${size}`, function (next) {
      const parser = parse(
        { bom: true, delimiter_auto: { size: size } },
        (err, data) => {
          if (err) return next(err);
          data.should.eql([
            ["a", "b"],
            ["1", "2"],
          ]);
          next();
        },
      );
      // Write one byte at a time
      for (const byte of Buffer.from("\ufeffa;b\n1;2", encoding)) {
        parser.write(Buffer.from([byte]));
      }
      parser.end();
    });
  }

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
