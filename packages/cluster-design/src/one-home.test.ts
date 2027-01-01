import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The gate of the defined fields of a record. Their home is `definedFields` of `@mark1russell7/system-stack`.
// The gate compares the shape of the code, not its names, because a copy usually gets a different name.

/** The shape of a copy: a record from the entries of a record, without the entries that are `undefined`. */
const COPY = /Object\.fromEntries\(\s*Object\.entries\([^;]*?\)\s*\.filter\(\s*\([^;]*?=>\s*(?:\w+(?:\[1\])?\s*!==\s*undefined|undefined\s*!==\s*\w+(?:\[1\])?),?\s*\),?\s*\)/;

const files = globSync("**/*.ts", { cwd: import.meta.dirname }).filter((file) => !file.endsWith(".test.ts"));

describe("the defined fields of a record", () => {
  it("have no second copy in the source", () => {
    // A wrong folder does not pass with an empty list.
    expect(files).toContain("typed-part.ts");
    expect(files.filter((file) => COPY.test(readFileSync(join(import.meta.dirname, file), "utf8")))).toEqual([]);
  });

  it.each([
    "const drop = (values: Values): Out =>\n  Object.fromEntries(Object.entries(values).filter((entry): entry is [string, Value] => entry[1] !== undefined));",
    "return Object.fromEntries(\n  Object.entries(all).filter(([, one]) => one !== undefined),\n) as Partial<All>;",
  ])("are found as a copy with other names: %j", (source) => {
    expect(source).toMatch(COPY);
  });

  it.each([
    "Object.fromEntries(Object.entries(rows).filter(([name]) => !over.has(name)));",
    "Object.fromEntries(Object.entries(fields).map(([name, spec]) => [name, fieldSchema(spec)]));",
  ])("are not found in code of a different shape: %j", (source) => {
    expect(source).not.toMatch(COPY);
  });
});
