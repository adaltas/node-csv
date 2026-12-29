/// <reference types="node" />

import { Options } from "./index.cjs";

export type Handler<T = unknown, U = unknown> = (record: T) => U;

type Output<U> = U extends number ? string : U;

export function transform<T = unknown, U = unknown>(
  records: Array<T>,
  handler: Handler<T, U>,
): Array<Output<U>>;
export function transform<T = unknown, U = unknown>(
  records: Array<T>,
  options: Options,
  handler: Handler<T, U>,
): Array<Output<U>>;

export { Options };
