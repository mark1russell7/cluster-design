/**
 * The classes of the parts of a computer, as data. Each class names its fields, and each field has a kind.
 * An amount has a kind of `@mark1russell7/quantity` and the unit that the fit rules read.
 */
import type { Kind, Quantity } from "@mark1russell7/quantity";
import { quantitySchema } from "@mark1russell7/quantity/schema";
import { z } from "zod";

/** This record is a field of a part class. */
export type FieldSpec =
  | { readonly kind: "text" }
  | { readonly kind: "texts" }
  | { readonly kind: "count" }
  | { readonly kind: "choice"; readonly options: readonly string[] }
  | { readonly kind: "amount"; readonly quantity: Kind; readonly unit: string };

/**
 * This table has the fields of each part class. The field `power` is the most power that one part takes, and
 * `idlePower` is its power at idle. The field `noise` is the most sound level of one part at 1 m, in dBA.
 * A memory part is one kit: `modules` modules of `moduleSize` each. The efficiency of a power supply is at a
 * half load, and its idle efficiency is at a load of 10 percent.
 *
 * The field `memoryFormFactor` of a board is the form of its memory slots. A desktop board takes the form `dimm`, and a
 * laptop takes the form `so-dimm`.
 */
export const PART_CLASSES = {
  cpu: {
    socket: { kind: "text" },
    cores: { kind: "count" },
    threads: { kind: "count" },
    tdp: { kind: "amount", quantity: "power", unit: "W" },
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
  },
  board: {
    socket: { kind: "text" },
    sockets: { kind: "count" },
    formFactor: { kind: "text" },
    memoryType: { kind: "text" },
    memoryFormFactor: { kind: "choice", options: ["dimm", "so-dimm"] },
    memorySlots: { kind: "count" },
    maxMemory: { kind: "amount", quantity: "data", unit: "GiB" },
    m2Slots: { kind: "count" },
    sataPorts: { kind: "count" },
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
  },
  memory: {
    memoryType: { kind: "text" },
    formFactor: { kind: "choice", options: ["dimm", "so-dimm"] },
    modules: { kind: "count" },
    moduleSize: { kind: "amount", quantity: "data", unit: "GiB" },
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
  },
  storage: {
    interface: { kind: "choice", options: ["m.2", "sata"] },
    capacity: { kind: "amount", quantity: "data", unit: "GB" },
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
    noise: { kind: "amount", quantity: "level", unit: "dBA" },
  },
  psu: {
    formFactor: { kind: "text" },
    output: { kind: "amount", quantity: "power", unit: "W" },
    efficiency: { kind: "amount", quantity: "ratio", unit: "%" },
    idleEfficiency: { kind: "amount", quantity: "ratio", unit: "%" },
    noise: { kind: "amount", quantity: "level", unit: "dBA" },
  },
  case: {
    boardFormFactors: { kind: "texts" },
    psuFormFactors: { kind: "texts" },
    gpuLength: { kind: "amount", quantity: "length", unit: "mm" },
    coolerHeight: { kind: "amount", quantity: "length", unit: "mm" },
    fanSlots: { kind: "count" },
  },
  cooler: {
    sockets: { kind: "texts" },
    height: { kind: "amount", quantity: "length", unit: "mm" },
    rating: { kind: "amount", quantity: "power", unit: "W" },
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
    noise: { kind: "amount", quantity: "level", unit: "dBA" },
  },
  fan: {
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
    noise: { kind: "amount", quantity: "level", unit: "dBA" },
  },
  gpu: {
    length: { kind: "amount", quantity: "length", unit: "mm" },
    power: { kind: "amount", quantity: "power", unit: "W" },
    idlePower: { kind: "amount", quantity: "power", unit: "W" },
    noise: { kind: "amount", quantity: "level", unit: "dBA" },
  },
} as const;

/** This type is the name of a part class. */
export type PartClass = keyof typeof PART_CLASSES;

/** This list has the names of the part classes, in the order of the table. */
export const PART_CLASS_NAMES: readonly PartClass[] = Object.keys(PART_CLASSES) as PartClass[];

/** This type is the value of a field of the kind `F`. */
export type FieldValue<F> = F extends { readonly kind: "text" }
  ? string
  : F extends { readonly kind: "texts" }
    ? readonly string[]
    : F extends { readonly kind: "count" }
      ? number
      : F extends { readonly kind: "choice"; readonly options: readonly (infer O)[] }
        ? O
        : Quantity;

/** This type is a part of the class `C`: its id, its name and the fields of its class. */
export type PartOf<C extends PartClass> = {
  readonly id: string;
  readonly class: C;
  readonly name: string;
} & { readonly [K in keyof (typeof PART_CLASSES)[C]]: FieldValue<(typeof PART_CLASSES)[C][K]> };

/** This type is a part of each class. */
export type Part = { [C in PartClass]: PartOf<C> }[PartClass];

/** This type is a part of the class `C` of which some fields are not known. A field that is not known is absent. */
export type KnownPartOf<C extends PartClass> = Pick<PartOf<C>, "id" | "class" | "name"> & {
  readonly [K in keyof (typeof PART_CLASSES)[C]]?: FieldValue<(typeof PART_CLASSES)[C][K]> | undefined;
};

/**
 * This type is a part of each class of which some fields are not known, for example a used part with no data sheet.
 * Each `Part` is also a `KnownPart`. A rule that reads an absent field gives the verdict `unread`.
 */
export type KnownPart = { [C in PartClass]: KnownPartOf<C> }[PartClass];

/** This function gives the schema of a field: a text, a list of texts, a count, a choice or an amount of its kind. */
export const fieldSchema = (spec: FieldSpec): z.ZodType => {
  switch (spec.kind) {
    case "text":
      return z.string().trim().min(1);
    case "texts":
      return z.array(z.string().trim().min(1));
    case "count":
      return z.number().int().nonnegative();
    case "choice":
      return z.enum(spec.options as [string, ...string[]]);
    case "amount":
      return quantitySchema(spec.quantity, { nonnegative: true });
  }
};

const classSchema =
  (known: boolean) =>
  (name: PartClass): z.ZodObject =>
    z.strictObject({
      id: z.string().trim().min(1),
      class: z.literal(name),
      name: z.string().trim().min(1),
      ...Object.fromEntries(Object.entries(PART_CLASSES[name]).map(([field, spec]) => [field, known ? fieldSchema(spec).optional() : fieldSchema(spec)])),
    });

const unionOf = (known: boolean): z.ZodType => z.discriminatedUnion("class", PART_CLASS_NAMES.map(classSchema(known)) as [z.ZodObject, ...z.ZodObject[]]);

/** This schema accepts a part of each class. A field that is not in the class of the part is a problem. */
export const partSchema: z.ZodType<Part> = unionOf(false) as unknown as z.ZodType<Part>;

/** This schema accepts a part of each class with absent fields. A field with a value that is not valid is a problem. */
export const knownPartSchema: z.ZodType<KnownPart> = unionOf(true) as unknown as z.ZodType<KnownPart>;

/** This record is a catalog of parts by their ids, or the problems of the parts that are not valid. */
export type CatalogResult<P extends KnownPart = Part> =
  | { readonly ok: true; readonly value: ReadonlyMap<string, P> }
  | { readonly ok: false; readonly problems: readonly string[] };

/**
 * This function reads a list of parts into a catalog. Each part that is not valid gives one problem, and an id
 * that two parts have gives one problem.
 *
 * @param values - The parts as data
 * @returns The catalog by id, or the problems
 */
export function readCatalog(values: readonly unknown[]): CatalogResult {
  return catalogOf(values, partSchema);
}

/**
 * This function reads a list of parts with absent fields into a catalog. Use it for the parts of an inventory. The check of a design
 * then gives `unread`, and not `fits`, for each rule that reads an absent field. Its problems are the problems of `readCatalog`.
 *
 * @param values - The parts as data
 * @returns The catalog by id, or the problems
 */
export function readKnownCatalog(values: readonly unknown[]): CatalogResult<KnownPart> {
  return catalogOf(values, knownPartSchema);
}

function catalogOf<P extends KnownPart>(values: readonly unknown[], schema: z.ZodType<P>): CatalogResult<P> {
  const problems: string[] = [];
  const catalog = new Map<string, P>();
  values.forEach((value, index) => {
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue === undefined || issue.path.length === 0 ? "" : ` at ${issue.path.join(".")}`;
      problems.push(`The part ${String(index)} is not valid${where}: ${issue?.message ?? "no detail"}.`);
      return;
    }
    if (catalog.has(parsed.data.id)) {
      problems.push(`The id ${parsed.data.id} is on two parts.`);
      return;
    }
    catalog.set(parsed.data.id, parsed.data);
  });
  return problems.length === 0 ? { ok: true, value: catalog } : { ok: false, problems };
}
