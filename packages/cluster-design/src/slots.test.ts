import { quantity } from "@mark1russell7/quantity";
import { seedOf } from "@mark1russell7/rigor-generators";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { WorkClass } from "./evaluate.ts";
import { MEMORY, RUNNER_SLOTS, THREADS, WORK_MEMORY, WORK_THREADS } from "./formulas.ts";
import type { Machine } from "./machine.ts";
import { measureDesign, type Measure } from "./measure.ts";
import { readCatalog, type Part } from "./parts.ts";
import { SAMPLE_PARTS } from "./sample.ts";
import { runnerSlots, type Share } from "./slots.ts";

const JOB: Share = { threads: 4, memory: 16 };
const NONE: Share = { threads: 0, memory: 0 };

describe("runnerSlots", () => {
  it("gives the smaller quotient of the threads and the memory, rounded down", () => {
    // The threads give 16 / 4 = 4 jobs, and the memory gives (64 - 2) / 16 = 3.875 jobs.
    expect(runnerSlots({ job: JOB, machine: { threads: 16, memory: 64 }, reserve: { threads: 0, memory: 2 } })).toBe(3);
    // The threads give (16 - 2) / 8 = 1.75 jobs, and the memory gives 7.75 jobs.
    expect(runnerSlots({ job: { threads: 8, memory: 8 }, machine: { threads: 16, memory: 64 }, reserve: { threads: 2, memory: 2 } })).toBe(1);
  });

  it("takes the other work from the machine before the jobs", () => {
    // The memory gives (128 - 40) / 16 = 5.5 jobs, and the threads give 7 jobs.
    expect(runnerSlots({ job: JOB, machine: { threads: 32, memory: 128 }, reserve: NONE, work: { threads: 4, memory: 40 } })).toBe(5);
  });

  it("does not use a resource that the job does not name", () => {
    // (128 x 1024 - 2048) MiB / 1534 MiB = 84.1.
    expect(runnerSlots({ job: { memory: 1534 / 1024 }, machine: { memory: 128 }, reserve: { memory: 2 } })).toBe(84);
    expect(runnerSlots({ job: { threads: 2 }, machine: { threads: 9 }, reserve: { threads: 0 } })).toBe(4);
  });

  it("gives 0 when the reserve is the full machine or more", () => {
    expect(runnerSlots({ job: { memory: 1 }, machine: { memory: 2 }, reserve: { memory: 2 } })).toBe(0);
    expect(runnerSlots({ job: { memory: 1 }, machine: { memory: 1 }, reserve: { memory: 4 } })).toBe(0);
  });

  it("gives 0 for a job with no size and for an amount that is not a number", () => {
    const machine: Share = { threads: 16, memory: 64 };
    for (const job of [{ threads: 0, memory: 16 }, { threads: 4, memory: -1 }, { threads: Number.NaN, memory: 16 }]) expect(runnerSlots({ job, machine, reserve: NONE })).toBe(0);
    expect(runnerSlots({ job: {}, machine: {}, reserve: {} })).toBe(0);
    expect(runnerSlots({ job: JOB, machine: { threads: 16, memory: Number.NaN }, reserve: NONE })).toBe(0);
  });

  it("ignores a field of the job that is not a resource", () => {
    const lab: WorkClass = { id: "lab", threads: 2, memory: 4 };
    // The threads give 16 / 2 = 8 jobs, and the memory gives (64 - 2) / 4 = 15.5 jobs.
    expect(runnerSlots({ job: lab, machine: { threads: 16, memory: 64 }, reserve: { threads: 0, memory: 2 } })).toBe(8);
  });

  it("needs each resource of the job in the machine", () => {
    // @ts-expect-error -- The machine has no memory.
    expect(runnerSlots({ job: { memory: 1 }, machine: {}, reserve: { memory: 0 } })).toBe(0);
  });
});

describe("runnerSlots and the program RUNNER_SLOTS", () => {
  /** This function gives the sample part of a class. */
  function partOf<C extends Part["class"]>(name: C): Extract<Part, { class: C }> {
    const part = SAMPLE_PARTS.find((each): each is Extract<Part, { class: C }> => each.class === name);
    if (part === undefined) throw new Error(`The sample has no part of the class ${name}.`);
    return part;
  }

  const PROGRAMS = { slots: RUNNER_SLOTS, threads: THREADS, memory: MEMORY, workThreads: WORK_THREADS, workMemory: WORK_MEMORY };
  type Values = Record<keyof typeof PROGRAMS, number>;
  const MEASURES: readonly Measure[] = Object.entries(PROGRAMS).map(([id, program]) => ({ id, sentence: id, unit: "count", program }));

  /** This function gives the value of each program at one machine. */
  function valuesOf(machine: Machine, parts: readonly Part[], options: { job: Share; reserve: Share; work: readonly WorkClass[] }): Values {
    const catalog = readCatalog(parts);
    if (!catalog.ok) throw new Error(catalog.problems.join(" "));
    const result = measureDesign([machine], catalog.value, { ...options, measures: MEASURES });
    if (!result.ok) throw new Error(result.problems.join(" "));
    return Object.fromEntries(
      result.values.map(({ measure, value, detail }) => {
        if (value === undefined) throw new Error(`${measure}: ${String(detail)}`);
        return [measure, value];
      }),
    ) as Values;
  }

  const share = (least: number, threads: number, memory: number): fc.Arbitrary<Share> =>
    fc.record({ threads: fc.double({ min: least, max: threads, noNaN: true }), memory: fc.double({ min: least, max: memory, noNaN: true }) });
  const sizes = fc.record({
    threads: fc.integer({ min: 1, max: 128 }),
    moduleSize: fc.integer({ min: 1, max: 128 }),
    processors: fc.integer({ min: 1, max: 2 }),
    modules: fc.integer({ min: 1, max: 8 }),
    units: fc.integer({ min: 0, max: 6 }),
  });

  it("differ for a job with a size of 0: measureDesign gives a problem, and the function gives 0", () => {
    const parts = [partOf("cpu"), partOf("memory")];
    const machine: Machine = { id: "node", lines: parts.map(({ id }) => ({ part: id, count: 1 })) };
    const options = { reserve: NONE, work: [] };
    expect(valuesOf(machine, parts, { ...options, job: JOB }).slots).toBeGreaterThan(0);
    const job: Share = { threads: 0, memory: 16 };
    expect(() => valuesOf(machine, parts, { ...options, job })).toThrow(/a job are not more than 0/);
    expect(runnerSlots({ job, machine: { threads: 16, memory: 64 }, reserve: NONE })).toBe(0);
  });

  it("give the same count for each machine, job, reserve and work", () => {
    const limits = new Set<string>();
    fc.assert(
      fc.property(sizes, share(0.1, 16, 32), share(0, 8, 16), share(0.1, 8, 16), (size, job, reserve, unit) => {
        const parts: Part[] = [
          { ...partOf("cpu"), id: "test-cpu", threads: size.threads },
          { ...partOf("memory"), id: "test-memory", modules: 1, moduleSize: quantity(size.moduleSize, "GiB") },
        ];
        const lines = [{ part: "test-cpu", count: size.processors }, { part: "test-memory", count: size.modules }];
        const machine: Machine = { id: "node", lines, work: size.units === 0 ? [] : [{ class: "lab", count: size.units }] };
        const values = valuesOf(machine, parts, { job, reserve, work: [{ id: "lab", ...unit }] });
        const full: Share = { threads: size.processors * size.threads, memory: size.modules * size.moduleSize };
        expect({ threads: values.threads, memory: values.memory }).toEqual(full);
        const rest = { machine: full, reserve, work: { threads: values.workThreads, memory: values.workMemory } };
        expect(runnerSlots({ job, ...rest })).toBe(values.slots);
        // The rule of two resources is the smaller count of the two rules of one resource.
        const byThreads = runnerSlots({ job: { threads: job.threads }, ...rest });
        const byMemory = runnerSlots({ job: { memory: job.memory }, ...rest });
        expect(Math.min(byThreads, byMemory)).toBe(values.slots);
        limits.add(values.slots === 0 ? "none" : byThreads < byMemory ? "threads" : byMemory < byThreads ? "memory" : "both");
      }),
      { seed: seedOf("cluster-design/runner-slots") | 0, numRuns: 300 },
    );
    // The machines of the test have each limit, thus no part of the rule is without a test.
    expect([...limits].sort()).toEqual(["both", "memory", "none", "threads"]);
  });
});
