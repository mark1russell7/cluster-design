/**
 * The design of a computer cluster as math. This package has the records of the parts and the machines of a design.
 * It also has the fit rules, which tell which parts fit in one machine. Its formulas give the measures of a machine:
 * its power, its heat, its noise and its capacity. A site holds the machines. Its rules and measures give the load of
 * each circuit, the heat and the noise of each room, and the cost of the electricity.
 *
 * A sweep of the design space gives the designs that keep each rule, and their Pareto front.
 *
 * The programs of backup power give the minutes and the charges of each battery of a site, and the rank of each battery.
 */
export * from "./parts.ts";
export * from "./typed-part.ts";
export * from "./machine.ts";
export * from "./formulas.ts";
export * from "./rules.ts";
export * from "./evaluate.ts";
export * from "./check.ts";
export * from "./measure.ts";
export { runnerSlots, type SlotInput, type SlotResource } from "./slots.ts";
export * from "./site.ts";
export * from "./site-formulas.ts";
export * from "./site-check.ts";
export * from "./design-space.ts";
export * from "./sweep.ts";
export * from "./backup.ts";
export * from "./cost.ts";
