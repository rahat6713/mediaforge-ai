import assert from "node:assert/strict";
import test from "node:test";
import { demoJobName, demoJobSchema, demoResultSchema } from "@mediaforge/contracts";

const job = { schemaVersion: 1, operationId: "local-1", payload: { value: 7 } };

test("versioned demo inputs and results round trip through JSON", () => {
  assert.equal(demoJobName, "demo.double");
  assert.deepEqual(demoJobSchema.parse(JSON.parse(JSON.stringify(job))), job);
  assert.deepEqual(demoResultSchema.parse({ doubled: 14 }), { doubled: 14 });
});

test("unsupported versions, ambiguous IDs and unbounded or unexpected fields are rejected", () => {
  for (const patch of [
    { schemaVersion: 2 },
    { schemaVersion: "1" },
    { operationId: "" },
    { operationId: "x:y" },
    { operationId: "x".repeat(65) },
    { extra: true },
    { payload: { value: 1, extra: true } },
    ...[-1, 0.1, "7", 1000001, Infinity].map((value) => ({ payload: { value } })),
  ])
    assert.equal(demoJobSchema.safeParse({ ...job, ...patch }).success, false);
  for (const result of [null, { doubled: 3 }, { doubled: 2_000_002 }, { doubled: 2, extra: true }])
    assert.equal(demoResultSchema.safeParse(result).success, false);
});
