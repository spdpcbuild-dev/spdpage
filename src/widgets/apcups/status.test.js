import { expect, it } from "vitest";

import { parseStatus } from "./status";

const record = (line) => {
  const data = Buffer.from(line, "ascii");
  const size = Buffer.alloc(2);
  size.writeUInt16BE(data.length);
  return Buffer.concat([size, data]);
};
it("parses NIS status records only when the terminating zero-length record arrives", () => {
  const framed = Buffer.concat([record("STATUS : ONLINE"), record("DATE : 2027:01:01"), Buffer.alloc(2)]);
  expect(parseStatus(framed.subarray(0, 1))).toBeNull();
  expect(parseStatus(framed.subarray(0, framed.length - 1))).toBeNull();
  expect(parseStatus(framed)).toEqual({ STATUS: "ONLINE", DATE: "2027:01:01" });
});
