import "should";
import { transform, Options } from "../lib/sync.js";

describe("api.types", function () {
  it("sync", function () {
    // With records + handler
    const transformer: string[] = transform(["record"], (record) => record);
    transformer.should.be.an.Array();
    // With records + options + handler
    transform(["record"], { consume: true }, (record) => record);
  });

  it("returns numeric results as strings", function () {
    const values: string[] = transform([0, 2], (n) => n * 2);
    values.should.eql(["0", "4"]);
    const mixed: (string | boolean)[] = transform(
      [0, 2],
      { parallel: 1 },
      (n) => (n === 0 ? false : n),
    );
    mixed.should.eql([false, "2"]);
  });

  it("Options", function () {
    (options: Options) => {
      const consume: boolean | undefined = options.consume;
      const parallel: number | undefined = options.parallel;
      const params: number = options.params as number;
      return { consume, parallel, params };
    };
  });
});
