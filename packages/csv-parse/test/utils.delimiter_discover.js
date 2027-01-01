import "should";
import { delimiter_discover } from "../lib/utils/delimiter_discover.js";

describe("Option `delimiter_auto`", function () {
  it("dominent characters has the most occurences", function () {
    // There is more `.` than `,`
    delimiter_discover("a.b,c.d\ne,f.g.h").should.eql(".");
    delimiter_discover([["a.b,c.d"], ["e,f.g.h"]]).should.eql(".");
  });

  it("dominent characters has a smaller deviance", function () {
    // There is more `x` than `.` but `.` has always 2 occurrences
    delimiter_discover("xa.xb,c.d\nxe,xf.g.h\nxe,xf.xg.h").should.eql(".");
    delimiter_discover([
      ["xa.xb,c.d"],
      ["xe,xf.g.h"],
      ["xe,xf.xg.h"],
    ]).should.eql(".");
  });

  it("dominent characters are boosted if prefered", function () {
    // `,` is more boosted than `.`
    delimiter_discover("1,a.b,c.d\n2,e,f.g.h").should.eql(",");
    delimiter_discover([["1,a.b,c.d"], ["2,e,f.g.h"]]).should.eql(",");
  });

  it("handle inconsistent field length", function () {
    delimiter_discover("1,a.b,c.d\n2,e\n3,f,g").should.eql(",");
    delimiter_discover([["1,a.b,c.d"], ["2,e"], ["3,f,g"]]).should.eql(",");
  });

  it("handle non-ASCII content", function () {
    delimiter_discover("café;thé\nnaïve;déjà").should.eql(";");
  });

  it("handle non-ASCII delimiter", function () {
    delimiter_discover("a、b、c\nd、e、f").should.eql("、");
    delimiter_discover("a¦b¦c\nd¦e¦f").should.eql("¦");
  });

  it("handle characters outside the BMP", function () {
    // An emoji is counted once and not as two surrogates
    delimiter_discover("a😀b😀c\nd😀e😀f").should.eql("😀");
    delimiter_discover("😀a,b\n😀c,d").should.eql(",");
  });

  it("preserve insertion order when scores tie", function () {
    const options = { preferred: {}, score: () => 1 };
    delimiter_discover([["ab"]], options).should.eql("b");
    delimiter_discover([["ba"]], options).should.eql("a");
  });
});
