/**
 * The reader of a typed part: one line of text that a person writes, for example `2x16GB DDR4-3200 SO-DIMM`.
 * The reader gives the class of the part, its count, and the fields that the line tells. The result is a guess, so a
 * person checks it. The reader gives no field that the line does not tell.
 */
import { quantity, type Quantity } from "@mark1russell7/quantity";
import type { PartClass } from "./parts.ts";

/** The kinds of a typed part that are not a part class: a small board, a battery backup, network gear, a cable and `other`. */
export const OTHER_PART_KINDS = ["sbc", "ups", "router", "switch", "nic", "cable", "other"] as const;

/** This type is the kind of a typed part: a part class, or a kind of `OTHER_PART_KINDS`. */
export type TypedPartKind = PartClass | (typeof OTHER_PART_KINDS)[number];

/** This type is the value of a field or of a fact of a typed part. */
export type TypedPartValue = string | number | Quantity;

/** This record is what the reader found in one line. */
export interface TypedPart {
  readonly kind: TypedPartKind;
  /** The count of the parts. A line of `2x16GB` gives two memory modules, and not one kit. */
  readonly count: number;
  /** The line without its count. */
  readonly name: string;
  /** The fields of the part class, with the names and the units of `PART_CLASSES`. A kind that is not a part class has none. */
  readonly fields: Readonly<Record<string, TypedPartValue>>;
  /** The other facts of the line, for example `speedMTs` of a memory module or `ports` of a switch. */
  readonly facts: Readonly<Record<string, TypedPartValue>>;
}

/** The most characters of a line. The reader ignores the rest. */
export const TYPED_PART_LENGTH = 300;

/**
 * The words of each kind. The first kind with a word in the line wins, so the order has a meaning. A `fan` comes
 * before the parts that can have a fan. A bare figure of watts comes last, and it is a power supply.
 */
const KIND_WORDS: readonly (readonly [TypedPartKind, RegExp])[] = [
  ["sbc", /raspberry|\bpi ?[0-5]\b|orange ?pi|odroid|jetson|rock ?pi|single[- ]board|\bsbc\b/i],
  ["ups", /\bups\b|battery backup|\d{3,4} ?va\b/i],
  ["router", /\brouter\b|openwrt|access point/i],
  ["switch", /\bswitch\b/i],
  ["nic", /\bnic\b|network (?:card|adapter)|ethernet (?:card|adapter)|wi-?fi (?:card|adapter)/i],
  ["cable", /\bcable\b|\badapter\b|\bcharger\b|\briser\b|\bdongle\b/i],
  ["cooler", /cooler|heat ?sink|\baio\b/i],
  ["fan", /\bfans?\b/i],
  ["psu", /\bpsu\b|power supply/i],
  ["gpu", /\b(?:gtx|rtx|radeon|geforce|quadro)\b|\brx ?\d{3,4}\b|\barc a\d{3}\b|graphics card|video card|\bgpu\b/i],
  ["case", /\bcase\b|chassis|\btower\b/i],
  ["board", /motherboard|mainboard|\bmobo\b/i],
  ["storage", /\b(?:ssd|hdd|nvme|sata)\b|\bm\.?2\b|hard (?:drive|disk)|\bdisk\b|\bdrive\b|\d ?tb\b/i],
  ["memory", /\bddr[2-5]|so-?dimm|\bdimm\b|\bram\b|\bmemory\b/i],
  ["cpu", /ryzen|threadripper|\bcore i[3579]\b|\bi[3579]-\d{4,5}|xeon|epyc|pentium|celeron|athlon|\bcpu\b|processor/i],
  ["psu", /\b\d{3,4} ?w(?:atts?)?\b/i],
];

/** The usual speeds of a memory module in MT/s. A bare number of a line is a speed only when it is one of them. */
const MEMORY_SPEEDS = /\b(1066|1333|1600|1866|2133|2400|2666|2933|3000|3200|3466|3600|4000|4400|4800|5200|5600|6000|6400)\b/;

/** This function gives the first group of a pattern as a number, or `undefined`. */
function figure(line: string, ...patterns: readonly RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const found = pattern.exec(line)?.[1];
    if (found !== undefined) return Number(found);
  }
  return undefined;
}

/** This function gives the count of a line, its name, and the size of one part. */
function countOfLine(line: string): { readonly count: number; readonly name: string; readonly size: { readonly value: number; readonly unit: "GB" | "TB" } | undefined } {
  const pair = /(\d{1,2})\s*[x×]\s*(\d+(?:\.\d+)?)\s*(gb|tb)\b/i.exec(line);
  const lead = /^(\d{1,2})\s*(?:[x×]|pcs?\b|sticks?\b)\s*/i.exec(line);
  const tail = /\s*[x×]\s*(\d{1,2})$/i.exec(line);
  const single = /(\d+(?:\.\d+)?)\s*(gb|tb)\b/i.exec(line);
  const [value, unit] = pair === null ? [single?.[1], single?.[2]] : [pair[2], pair[3]];
  const size = value === undefined || unit === undefined ? undefined : { value: Number(value), unit: unit.toUpperCase() as "GB" | "TB" };
  const counted = lead?.[1] ?? tail?.[1] ?? pair?.[1];
  const name = lead !== null ? line.slice(lead[0].length) : tail !== null ? line.slice(0, tail.index) : line;
  return { count: Math.max(1, Number(counted ?? 1)), name: name.trim() === "" ? line : name.trim(), size };
}

const drop = (values: Readonly<Record<string, TypedPartValue | undefined>>): Record<string, TypedPartValue> =>
  Object.fromEntries(Object.entries(values).filter((entry): entry is [string, TypedPartValue] => entry[1] !== undefined));

/**
 * This function reads one typed line as a part. A line with no known word gives the kind `other`.
 *
 * - The size of a memory module is in GiB, as its label means it. The memory of a graphics card or a small board is also in GiB.
 * - The size of a drive is in the unit of the line.
 *
 * @param text - The line that a person wrote
 * @returns The kind, the count, the name, the fields of the part class and the other facts
 */
export function readTypedPart(text: string): TypedPart {
  const line = text.slice(0, TYPED_PART_LENGTH).trim();
  const kind = KIND_WORDS.find(([, words]) => words.test(line))?.[0] ?? "other";
  const { count, name, size } = countOfLine(line);
  const inGib = size === undefined ? undefined : quantity(size.unit === "TB" ? size.value * 1024 : size.value, "GiB");
  const watts = figure(line, /(\d{2,4})\s*w(?:atts?)?\b/i);
  const output = watts === undefined ? undefined : quantity(watts, "W");
  const read = (fields: Readonly<Record<string, TypedPartValue | undefined>>, facts: Readonly<Record<string, TypedPartValue | undefined>>): TypedPart => ({
    kind,
    count,
    name,
    fields: drop(fields),
    facts: drop(facts),
  });
  switch (kind) {
    case "memory": {
      const type = figure(line, /ddr\s*([2-5])/i);
      return read(
        {
          memoryType: type === undefined ? undefined : `ddr${String(type)}`,
          formFactor: /so-?dimm|laptop|notebook/i.test(line) ? "so-dimm" : /\bu?dimm\b|desktop/i.test(line) ? "dimm" : undefined,
          modules: 1,
          moduleSize: inGib,
        },
        {
          speedMTs: figure(line, /ddr[2-5][- ]?(\d{3,4})\b/i, /\b(\d{3,4})\s*(?:mhz|mt\/s)/i, MEMORY_SPEEDS),
          casLatency: figure(line, /\bc(?:l|as)? ?(\d{1,2})\b/i),
          kitModules: /\bkit\b/i.test(line) && count > 1 ? count : undefined,
        },
      );
    }
    case "storage":
      return read(
        {
          interface: /nvme|\bm\.?2\b/i.test(line) ? "m.2" : /sata|hdd|hard (?:drive|disk)/i.test(line) ? "sata" : undefined,
          capacity: size === undefined ? undefined : quantity(size.value, size.unit),
        },
        { medium: /hdd|hard (?:drive|disk)|\brpm\b/i.test(line) ? "hdd" : /ssd|nvme|\bm\.?2\b/i.test(line) ? "ssd" : undefined },
      );
    case "psu":
      return read({ output }, { eightyPlus: /\b(titanium|platinum|gold|silver|bronze|white)\b/i.exec(line)?.[1]?.toLowerCase() });
    case "gpu":
      return read({}, { videoMemory: inGib });
    case "ups":
      return read({}, { capacityVa: figure(line, /(\d{3,4})\s*va\b/i), output });
    case "sbc":
      return read({}, { memory: inGib });
    case "router":
    case "switch":
      return read({}, { ports: figure(line, /(\d{1,2})[- ]?ports?\b/i) });
    default:
      return read({}, {});
  }
}
