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

  it("discovers the delimiter with a quoted field after an unquoted field", function () {
    const input = 'id,name\n1,"Jane"\n2,Max\n';
    parse_sync(input, { delimiter_auto: true }).should.eql([
      ["id", "name"],
      ["1", "Jane"],
      ["2", "Max"],
    ]);
  });

  it("excludes quoted separators, doubled quotes and embedded newlines from scoring", function () {
    const input = '"id";"text"\r\n1;"a,b,b\r\n""x,y"""\r\n2;"p,q,q"';
    parse_sync(input, { delimiter_auto: true }).should.eql([
      ["id", "text"],
      ["1", 'a,b,b\r\n"x,y"'],
      ["2", "p,q,q"],
    ]);
  });

  it("uses the configured quote, escape and record delimiter", function () {
    const input = "id|text::1|'x\\'y,::,z'::2|'a,b,c'";
    parse_sync(input, {
      delimiter_auto: true,
      quote: "'",
      escape: "\\",
      record_delimiter: "::",
    }).should.eql([
      ["id", "text"],
      ["1", "x'y,::,z"],
      ["2", "a,b,c"],
    ]);
  });

  it("ignores an unmatched quote in a commented preamble", function () {
    const input = '# "export,,, metadata\nid;name\n1;"Jane"\n2;Max';
    parse_sync(input, { delimiter_auto: true, comment: "#" }).should.eql([
      ["id", "name"],
      ["1", "Jane"],
      ["2", "Max"],
    ]);
  });

  it("treats quotes as data when quoting is disabled", function () {
    const input = 'id;name\n1;a"b\n2;Max';
    parse_sync(input, { delimiter_auto: true, quote: false }).should.eql([
      ["id", "name"],
      ["1", 'a"b'],
      ["2", "Max"],
    ]);
  });

  it("parses a stream when the discovery sample ends inside a quoted field", function (next) {
    const input = 'id;value\n1;"a,b,c,d"\n2;"p,q"';
    const parser = parse({ delimiter_auto: { size: 15 } }, (err, records) => {
      if (err) return next(err);
      records.should.eql([
        ["id", "value"],
        ["1", "a,b,c,d"],
        ["2", "p,q"],
      ]);
      next();
    });
    for (const character of input) parser.write(character);
    parser.end();
  });

  it("reports an unclosed quote in the original input", function () {
    (() =>
      parse_sync('a;b\nc;"unfinished', { delimiter_auto: true })).should.throw({
      code: "CSV_QUOTE_NOT_CLOSED",
    });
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
    char_codes.length.should.eql(127);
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
