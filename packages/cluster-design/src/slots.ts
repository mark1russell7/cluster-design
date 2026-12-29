/**
 * The entry `/slots`: the rule `runner-slots` as a plain function, with no Vex program and no record of a machine.
 *
 * The program `RUNNER_SLOTS` reads the tree of a design. A caller that knows only the threads or only the memory of a
 * machine has no tree. A property test holds this function and the program equal. This module imports only types.
 */
import type { Share } from "./variables.ts";

export type { Share } from "./variables.ts";

/** This type is the name of a resource that limits the jobs of a machine. */
export type SlotResource = keyof Share;

/** This record is the input of `runnerSlots`. The type parameter is the resources that limit the jobs. */
export interface SlotInput<R extends SlotResource = SlotResource> {
  /** The size of one job. A resource that this record does not name is no limit. */
  readonly job: Readonly<Record<R, number>>;
  /** The full amount of each resource of the machine. The memory is in GiB. */
  readonly machine: Readonly<Record<NoInfer<R>, number>>;
  /** The amount that the system of the machine keeps. It has no default, thus a caller always gives it. */
  readonly reserve: Readonly<Record<NoInfer<R>, number>>;
  /** The amount that the other work of the machine takes. The default is nothing. */
  readonly work?: Readonly<Record<NoInfer<R>, number>> | undefined;
}

/** Each resource of a share. The type fails the build when `Share` gets a field that is not here. */
const RESOURCES = Object.keys({ threads: true, memory: true } satisfies Record<SlotResource, true>) as readonly SlotResource[];

/**
 * This function gives the CI jobs that a machine runs at one time, as the program `RUNNER_SLOTS` gives them. It is a function with no effect.
 * The count is the smallest quotient of a free amount by the size of a job. It is rounded down, and it is not less than 0.
 * The free amount is the amount of the machine less the reserve and less the other work.
 *
 * A job with no resource, or with a size that is not more than 0, gives 0. An amount that is not a number also gives 0.
 * `measureDesign` is different here: it gives a problem and no count for a size that is not more than 0.
 * The function ignores each field of the job that is not a resource, for example the `id` of a `WorkClass`.
 *
 * @param input - The size of a job, the machine, its reserve and its other work
 * @returns The count of the jobs
 */
export function runnerSlots<R extends SlotResource>({ job, machine, reserve, work }: SlotInput<R>): number {
  const named = RESOURCES.filter((resource): resource is R => Object.hasOwn(job, resource));
  const quotients = named.map((resource) => (job[resource] > 0 ? (machine[resource] - reserve[resource] - (work?.[resource] ?? 0)) / job[resource] : 0));
  const slots = quotients.length === 0 ? 0 : Math.floor(Math.max(0, Math.min(...quotients)));
  return Number.isNaN(slots) ? 0 : slots;
}
