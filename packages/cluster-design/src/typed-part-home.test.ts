import { definedFields } from "@mark1russell7/system-stack";
import { expect, it, vi } from "vitest";
import { readTypedPart } from "./typed-part.ts";

// The mock keeps the work of each function, and it records the calls of `definedFields`.
vi.mock("@mark1russell7/system-stack", async (importActual) => {
  const actual = await importActual<typeof import("@mark1russell7/system-stack")>();
  return { ...actual, definedFields: vi.fn(actual.definedFields) };
});

it("takes the fields and the facts of a typed part from `definedFields` of system-stack", () => {
  const part = readTypedPart("2x16GB DDR4-3200");
  const results = vi.mocked(definedFields).mock.results.map((result) => result.value as unknown);
  expect(results).toHaveLength(2);
  // The same objects: a local copy of the function gives other ones.
  expect(part.fields).toBe(results[0]);
  expect(part.facts).toBe(results[1]);
});
