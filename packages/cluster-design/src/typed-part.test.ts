import { quantity } from "@mark1russell7/quantity";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { knownPartSchema, PART_CLASSES, type PartClass } from "./parts.ts";
import { readTypedPart, TYPED_PART_LENGTH, type TypedPart } from "./typed-part.ts";

const isClass = (kind: string): kind is PartClass => Object.hasOwn(PART_CLASSES, kind);

describe("the reader of a typed part", () => {
  it.each<readonly [string, TypedPart]>([
    [
      "2x16GB DDR4-3200 CL16 SO-DIMM kit",
      { kind: "memory", count: 2, name: "16GB DDR4-3200 CL16 SO-DIMM kit", fields: { memoryType: "ddr4", formFactor: "so-dimm", modules: 1, moduleSize: quantity(16, "GiB") }, facts: { speedMTs: 3200, casLatency: 16, kitModules: 2 } },
    ],
    ["8 GB DDR3 1600 desktop", { kind: "memory", count: 1, name: "8 GB DDR3 1600 desktop", fields: { memoryType: "ddr3", formFactor: "dimm", modules: 1, moduleSize: quantity(8, "GiB") }, facts: { speedMTs: 1600 } }],
    ["1TB NVMe SSD", { kind: "storage", count: 1, name: "1TB NVMe SSD", fields: { interface: "m.2", capacity: quantity(1, "TB") }, facts: { medium: "ssd" } }],
    ["500 GB hard drive x 3", { kind: "storage", count: 3, name: "500 GB hard drive", fields: { interface: "sata", capacity: quantity(500, "GB") }, facts: { medium: "hdd" } }],
    ["750W gold", { kind: "psu", count: 1, name: "750W gold", fields: { output: quantity(750, "W") }, facts: { eightyPlus: "gold" } }],
    ["GTX 1080 Ti 11GB", { kind: "gpu", count: 1, name: "GTX 1080 Ti 11GB", fields: {}, facts: { videoMemory: quantity(11, "GiB") } }],
    ["1500VA 900W battery backup", { kind: "ups", count: 1, name: "1500VA 900W battery backup", fields: {}, facts: { capacityVa: 1500, output: quantity(900, "W") } }],
    ["Raspberry Pi 4 8GB", { kind: "sbc", count: 1, name: "Raspberry Pi 4 8GB", fields: {}, facts: { memory: quantity(8, "GiB") } }],
    ["8-port switch", { kind: "switch", count: 1, name: "8-port switch", fields: {}, facts: { ports: 8 } }],
    ["3 x 120mm fan", { kind: "fan", count: 3, name: "120mm fan", fields: {}, facts: {} }],
    ["a box of screws", { kind: "other", count: 1, name: "a box of screws", fields: {}, facts: {} }],
    ["", { kind: "other", count: 1, name: "", fields: {}, facts: {} }],
  ])("reads %j", (line, part) => {
    expect(readTypedPart(line)).toEqual(part);
  });

  it("gives no field that the line does not tell", () => {
    // The strict check also finds a field that has the value `undefined`.
    expect(readTypedPart("some RAM")).toStrictEqual({ kind: "memory", count: 1, name: "some RAM", fields: { modules: 1 }, facts: {} });
  });

  it("reads the count, the size, the type and the form of each memory line", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 16 }), fc.constantFrom(4, 8, 16, 32, 48), fc.constantFrom(3, 4, 5), fc.constantFrom("so-dimm", "dimm"), (count, size, type, form) => {
        const part = readTypedPart(`${String(count)} x ${String(size)} GB DDR${String(type)} ${form.toUpperCase()}`);
        expect(part).toMatchObject({ kind: "memory", count, fields: { memoryType: `ddr${String(type)}`, formFactor: form, modules: 1, moduleSize: quantity(size, "GiB") } });
      }),
    );
  });

  it("gives fields that the schema of the class accepts, for each text", () => {
    const words = fc.constantFrom("2x", "16GB", "1 TB", "DDR4", "SO-DIMM", "NVMe", "SATA", "750W", "psu", "kit", "RTX", "ups", "900va", "x 3", "0x", "case", "Ryzen", "°", "0 GB");
    const text = fc.oneof(fc.string({ maxLength: 60 }), fc.array(words, { maxLength: 8 }).map((list) => list.join(" ")));
    fc.assert(
      fc.property(text, (line) => {
        const part = readTypedPart(line);
        expect(Number.isInteger(part.count) && part.count >= 1).toBe(true);
        if (!isClass(part.kind)) expect(part.fields).toEqual({});
        else expect(knownPartSchema.safeParse({ id: "p", class: part.kind, name: "p", ...part.fields }).success).toBe(true);
      }),
    );
  });

  it("reads only the start of a long line", () => {
    expect(readTypedPart(`${"a ".repeat(TYPED_PART_LENGTH)} DDR4`).kind).toBe("other");
  });
});
