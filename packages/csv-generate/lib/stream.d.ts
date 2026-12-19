import { Options } from "./index.js";

type Row = (string | number | null)[];

declare function generate(
  options?: Options & { objectMode?: false; object_mode?: false },
): ReadableStream<Buffer>;
declare function generate(
  options: Options &
    (
      | { objectMode: true; object_mode?: true }
      | { object_mode: true; objectMode?: true }
    ),
): ReadableStream<Row>;
declare function generate(options?: Options): ReadableStream<Buffer | Row>;

export { generate, Options };
