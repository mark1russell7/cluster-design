# @mark1russell7/cluster-design

The design of a computer cluster as math. This package has the records of the parts, the machines of a design, and the fit rules that tell which parts fit in one machine. It also has the formulas of a machine: its power, its heat, its noise and its capacity. A site holds the machines. Its rules and measures give the load of each circuit, the heat and the noise of each room, and the cost of the electricity.

The cost programs give the price of the parts to buy and the cost of a design over a horizon. The programs of backup power give the minutes and the charges of each battery of a site.

```sh
pnpm add @mark1russell7/cluster-design
```

The package has no prices, no site and no backup record of its own. They are input data.

## The model

- A **part** has a class and the fields of its class. `PART_CLASSES` is the table of the classes: `cpu`, `board`, `memory`, `storage`, `psu`, `case`, `cooler`, `fan` and `gpu`.
- A field is a text, a list of texts, a count, a choice, or an **amount** with a unit from `@mark1russell7/quantity`.
- A **machine** has an id and part lines. A part line is the id of a part and its count.
- A machine can also have **work lines**. A work line is the id of a class of work and the count of its units. The option `work` gives the classes.
- A **fit rule** is a Vex program as data. It evaluates at one machine and reads the part lines of the machine.

## Check a design

```ts
import { checkDesign, overall, readCatalog } from "@mark1russell7/cluster-design";

const catalog = readCatalog(parts); // the parts as data, from a file or a market
if (!catalog.ok) throw new Error(catalog.problems.join("\n"));

const result = checkDesign([{ id: "node-1", lines: [{ part: "cpu-a", count: 1 } /* ... */] }], catalog.value);
if (result.ok) console.log(overall(result.findings)); // "fits", "breaks" or "unread"
```

Each finding has a machine, a rule, the sentence of the rule and a verdict:

| Verdict | Meaning |
| --- | --- |
| `fits` | The program of the rule gave `true`. |
| `breaks` | The program gave `false`. |
| `unread` | The program gave an error value, or a value that is not `true` or `false`. The field `detail` has the reason. |

A rule that cannot read a part gives `unread`, and not `fits`. For example, a machine with no case gives `unread` for the rule `board-in-case`, and `breaks` for the rule `one-case`.

The option `psuLoad` sets the load limit of a power supply, as a ratio of its output. The default is 0.8.

### Parts with absent fields

A used part often has no data sheet. `readKnownCatalog` reads a list of parts in which a field can be absent. Each function of this package that takes a catalog also takes this catalog. A rule that reads an absent field gives `unread`, and not `fits`. A field with a value that is not valid is a problem.

### Typed parts

`readTypedPart` reads one line that a person writes:

```ts
readTypedPart("2x16GB DDR4-3200 SO-DIMM");
// { kind: "memory", count: 2, name: "16GB DDR4-3200 SO-DIMM",
//   fields: { memoryType: "ddr4", formFactor: "so-dimm", modules: 1, moduleSize: 16 GiB }, facts: { speedMTs: 3200 } }
```

`fields` has the fields of the part class. `facts` has the other facts of the line. The kind can also be a thing that is not a part class, for example `switch`, `ups` or `other`. The result is a guess, so a person checks it.

## The fit rules

| Rule | The sentence that it holds |
| --- | --- |
| `one-board` | A machine has one board. |
| `one-case` | A machine has one case. |
| `one-psu` | A machine has one power supply. |
| `cpu-count` | A machine has a processor, and not more processors than the sockets of its board. |
| `cpu-socket` | Each processor fits the socket of the board. |
| `cooler-count` | Each processor has one cooler. |
| `cooler-socket` | Each cooler fits the socket of the board. |
| `cooler-rating` | Each cooler takes the thermal design power of the hottest processor. |
| `cooler-height` | Each cooler fits in the height of the case. |
| `memory-count` | A machine has a memory kit. |
| `memory-type` | Each memory kit has the memory type of the board. |
| `memory-form` | Each memory kit has the form of the memory slots of the board. |
| `memory-slots` | The memory modules fit in the memory slots of the board. |
| `memory-size` | The memory is not more than the most memory of the board. |
| `board-in-case` | The case takes the form factor of the board. |
| `psu-in-case` | The case takes the form factor of the power supply. |
| `fan-slots` | The fans fit in the fan slots of the case. |
| `gpu-length` | Each graphics card fits in the length of the case. |
| `m2-slots` | The M.2 drives fit in the M.2 slots of the board. |
| `sata-ports` | The SATA drives fit in the SATA ports of the board. |
| `idle-power` | Each part takes less power at idle than its most power, or the same power. |
| `psu-efficiency` | The efficiencies of the power supply are more than 0 percent and not more than 100 percent. |
| `psu-load` | The most power of the parts is not more than the load limit of the power supply. |
| `work-threads` | The work lines take not more threads than the processors give, less the reserve. |
| `work-memory` | The work lines take not more memory than the machine has, less the reserve. |

## The measures of a machine

`measureDesign` gives the value of each measure at each machine, with its unit. Each measure is a Vex program too.

| Measure | Unit | Value |
| --- | --- | --- |
| `power` | W | The most power of the parts: the sum of the count times the power of each line. |
| `power-limit` | W | The load limit of the power supply: its output times `psuLoad`. |
| `power-output` | W | The output of the power supply. |
| `idle-power` | W | The power of the parts at idle: the sum of the count times the `idlePower` of each line. |
| `wall-power` | W | The most power from the wall: `power` divided by the `efficiency` of the power supply. |
| `wall-idle-power` | W | The power from the wall at idle: `idle-power` divided by the `idleEfficiency` of the power supply. |
| `noise` | dBA | The most sound level of the parts together, at 1 m. |
| `cores` | count | The sum of the cores of the processors. |
| `threads` | count | The sum of the threads of the processors. |
| `memory` | GiB | The sum of the count times the modules times the module size of each memory kit. |
| `storage` | GB | The sum of the capacity of the drives. |
| `runner-slots` | count | The CI jobs that the machine runs at one time, in the share that the reserve and the work lines leave. |
| `work-threads` | count | The sum of the count times the threads of each work line. |
| `work-memory` | GiB | The sum of the count times the memory of each work line. |
| `free-threads` | count | `threads` less the reserve and less `work-threads`. |
| `free-memory` | GiB | `memory` less the reserve and less `work-memory`. |

The rule `psu-load` reads the programs of `power` and `power-limit`. Thus the measures and the rule always agree. A test with random designs holds this. The rule `memory-size` reads the program of `memory` in the same way.

`src/formulas.ts` has each program, and the entry exports them: `POWER_DRAW`, `IDLE_DRAW`, `WALL_POWER`, `NOISE`, `RUNNER_SLOTS` and the others.

### Heat

Each watt from the wall becomes heat in the room. Thus `wall-power` is also the most heat of the machine, and `wall-idle-power` is its heat at idle. The efficiency of a power supply is at a half load. Its idle efficiency is at a load of 10 percent.

### Noise

The program `noise` adds the sound energy of the parts, and not their levels in dBA. It gives 10 log10 of the sum of the count times 10^(L/10) of each line. Two equal sources give 3 dB more than one source. Ten equal sources give 10 dB more.

Each level is the level of one part at 1 m, as a data sheet gives it. The classes with the field `noise` are `storage`, `psu`, `cooler`, `fan` and `gpu`.

### Runner slots

The program `runner-slots` gives the CI jobs that fit in the threads and the memory of a machine. The system of the machine keeps a reserve, and the work lines take their share. The value is the smaller quotient, rounded down, and not less than 0:

```text
floor(max(0, min(free threads / job threads, free memory / job memory)))
free threads = threads - reserve threads - work threads
free memory  = memory - reserve memory - work memory
```

A machine with no work lines has no work threads and no work memory.

The option `job` sets the size of one job. The default `DEFAULT_JOB` is 4 threads and 16 GiB, the size of a standard hosted runner of GitHub for a public repository. The option `reserve` sets the reserve of the system. The default `DEFAULT_RESERVE` is no thread and 2 GiB.

```ts
const result = measureDesign(machines, catalog, { job: { threads: 2, memory: 7 }, reserve: { threads: 1, memory: 4 } });
```

`evaluateDesign` evaluates other programs at each machine of a design, with the same tree and the same variables.

The function `runnerSlots` gives the same count from plain numbers, with no design and no Vex program. It is for a caller that knows only the resources of a machine. A resource that the job does not name is no limit:

```ts
import { runnerSlots } from "@mark1russell7/cluster-design/slots";

runnerSlots({ job: { threads: 4, memory: 16 }, machine: { threads: 16, memory: 64 }, reserve: { threads: 0, memory: 2 } }); // 3
runnerSlots({ job: { memory: 1.5 }, machine: { memory: 128 }, reserve: { memory: 2 } }); // 84
```

The field `work` gives the resources that other work takes. The function has no default reserve. A job with a size of 0 or less gives 0. A property test holds the function and the program `RUNNER_SLOTS` equal for random machines, jobs, reserves and work lines. The entry `/slots` loads no other module.

### A mix of work

A machine can run other work next to its CI jobs: sessions, workers of quick checks, services or labs. The option `work` gives the classes of work. Each class has an id, and one unit of the class takes its threads and its memory. A class that shares the processors gives the mean threads of one unit. The work lines of a machine give the count of the units of each class.

```ts
const work = [
  { id: "session", threads: 1, memory: 4 },
  { id: "service", threads: 2, memory: 8 },
];
const machine = { id: "node-1", lines, work: [{ class: "session", count: 4 }, { class: "service", count: 1 }] };
const result = measureDesign([machine], catalog, { work, measures: [...MACHINE_MEASURES, ...workMeasures(work)] });
```

The work lines take their share first, and the CI jobs take the rest. The rules `work-threads` and `work-memory` tell if the work lines fit in the machine less the reserve. `workMeasures` gives two measures for each class:

| Measure | Unit | Value |
| --- | --- | --- |
| `work-<id>` | count | The units of the class on the machine. |
| `capacity-<id>` | count | The units of the class on the machine, plus the units of the class that fit in the free share. |

A work line with a class that the options do not have is a problem of the input. A class with an empty id, an id on two classes, or threads or memory of 0 or less is also a problem. A demand that is not a whole number of 0 or more is a problem too. The record of a work line in the tree has the kind `work` and the class `work`. Thus a test of a part class gives false for it.

The split of each machine is a parameter. The option `split` of the design space makes it a stage of the search (the part [The split of the work](#the-split-of-the-work)).

## A site

A **site** holds the machines of a design. It is input data: the price of electricity, the circuits, the rooms and the place of each machine. This package has no site of its own.

| Record | Fields |
| --- | --- |
| site | `format` (`site/1`), `price` (a price of energy, for example `USD/kWh`), `circuits`, `rooms` and `places` |
| circuit | `id`, `voltage` (V), `breaker` (A, the rating of the breaker), `sockets` (the free sockets) and `otherLoad` (W, the power of the other loads) |
| room | `id`, `places` (the places for machines), `heatLimit` (W, the heat that the cooling of the room takes away) and `noiseLimit` (dBA) |
| place | `machine`, `circuit` and `room`: the circuit that the machine plugs into, and the room that it stands in |

`readSite` reads a site from data. An amount with a unit of a different kind is a problem, for example a breaker in watts.

```ts
import { checkSite, measureSite, readSite } from "@mark1russell7/cluster-design";

const site = readSite(data); // the site as data, from a private file
if (!site.ok) throw new Error(site.problems.join("\n"));

const check = checkSite(site.value, machines, catalog); // the findings of each circuit and each room
const measures = measureSite(site.value, machines, catalog); // the value of each measure, with its unit
```

`siteTree` makes the tree of the evaluation. The root is the site, and its children are the circuits and the rooms. The machines are the children of their circuits, and each machine has the id of its room. Each machine of the design has one place. A place that names a machine, a circuit or a room that is not in the input is a problem. A machine with no place is a problem too.

The option `continuousLoad` sets the continuous load limit of a circuit, as a ratio of the rating of its breaker. The default is 0.8, the limit that the electrical code of the United States sets for a continuous load. A machine that runs CI jobs for hours is a continuous load.

The limit and the current of a circuit are the formulas `ratedLimit` and `loadCurrent` of [`@mark1russell7/electrical`](https://www.npmjs.com/package/@mark1russell7/electrical). That package is the home of the circuit math. This package gives the loads: the power of the machines on each circuit.

### The rules of a site

| Rule | Level | The sentence that it holds |
| --- | --- | --- |
| `circuit-load` | circuit | The most power of a circuit is not more than its continuous load limit. |
| `circuit-plugs` | circuit | The power supplies on a circuit are not more than its free sockets. |
| `room-heat` | room | The most heat of the machines in a room is not more than the heat limit of the room. |
| `room-noise` | room | The most sound level of the machines in a room is not more than the noise limit of the room. |
| `room-places` | room | The machines in a room are not more than the places of the room. |
| `demand-<id>` | site | The machines of the site have the demand of the work class, or more. `siteWorkRules` gives one rule for each class with a demand. |

The check adds the rules of the demands by default. The option `rules` gives other rules.

A rule gives the verdict `unread` when it cannot read a value. For example, a machine with no power supply has no power from the wall. Thus its circuit and its room get `unread`, and not `fits`.

### The measures of a site

| Measure | Level | Unit | Value |
| --- | --- | --- | --- |
| `power` | site | W | The sum of the `wall-power` of the machines. |
| `idle-power` | site | W | The sum of the `wall-idle-power` of the machines. |
| `cost` | site | USD | The cost of a month when each machine takes its most power: `power` in kW, times 730.485 hours, times `price`. |
| `idle-cost` | site | USD | The cost of a month when each machine is idle. |
| `runner-slots` | site | count | The sum of the `runner-slots` of the machines, with the size of a job of the options. |
| `work-threads` | site | count | The sum of the `work-threads` of the machines. |
| `work-memory` | site | GiB | The sum of the `work-memory` of the machines. |
| `free-threads` | site | count | The sum of the `free-threads` of the machines. |
| `free-memory` | site | GiB | The sum of the `free-memory` of the machines. |
| `load` | circuit | W | The `wall-power` of the machines on the circuit, plus its `otherLoad`. |
| `idle-load` | circuit | W | The `wall-idle-power` of the machines on the circuit, plus its `otherLoad`. |
| `current` | circuit | A | `load` divided by `voltage`. |
| `limit` | circuit | W | `voltage` times `breaker` times `continuousLoad`. |
| `plugs` | circuit | count | The power supplies of the machines on the circuit. |
| `heat` | room | W | The `wall-power` of the machines in the room. |
| `idle-heat` | room | W | The `wall-idle-power` of the machines in the room. |
| `noise` | room | dBA | The sound level of the machines in the room together, at 1 m from each machine. A room with no machine gives 0. |
| `machines` | room | count | The machines in the room. |

`siteWorkMeasures` gives the measures `work-<id>` and `capacity-<id>` of a site for each class of work: the sums of the machines.

The programs of a site use the programs of a machine. Thus a site and its machines always agree. The options of a site also take the options of a design. These are the size of a job, the reserve of a machine, the classes of work and the load limit of a power supply. The rule `circuit-load` reads the programs of `load` and `limit`, and a property test holds that the rule and the measures agree. A month is a mean month of the Gregorian calendar: 730.485 hours, from the unit `mo` of `@mark1russell7/quantity`.

## The design space

A **design space** holds each design that adds copies of one new machine to a site. Each design is a config of a space of `@mark1russell7/strategy-space`. Thus a search can go through the designs, and each design has a stable id.

| Stage | Options | Param |
| --- | --- | --- |
| one stage for each slot of the new machine | the parts of the class of the slot | `count`, when the slot has a range |
| one stage `work-<id>` for each range of the split | the id of the work class | `count`, the units of the class on each new machine |
| `copies` | `copies` | `count`, the count of the new machines |
| `placement` | `fill` and `spread` | none |

The default slots are one processor, one board, 1 to 4 memory kits and two kinds of drive with 1 to 4 drives each. Then one power supply, one case and one cooler follow. The second drive, the fans and the graphics card are optional. The first slot of a class has the name of the class, and the next one has the name `<class>-2`.

```ts
import { checkDesignConfig, designSpace } from "@mark1russell7/cluster-design";

const made = designSpace(catalog); // the space of the catalog, with its constraints
if (!made.ok) throw new Error(made.problems.join("\n"));

const verdict = checkDesignConfig(made.value, config, { catalog, site, fixed }); // one verdict, with the findings
```

### The constraints

The fit rules give the constraints of the space. Each constraint has its reason in `derived`, and each part that a rule removes is in `excluded`.

- A fit rule of one class removes a part that breaks the rule at each count of its slot.
- A fit rule of two classes forbids a pair of parts that breaks the rule at each pair of counts. For example, a processor of the socket S2 does not go on a board of the socket S1.
- Two slots of one class with the same range take their parts in the order of the catalog. Thus a design does not have the same part in two slots, and two orders of one machine are one config.

The derivation reads only the classes with one slot, because there each machine has the same lines of the rule. A property test holds that each rule reads only the lines of its classes. A second property test holds that each config that a constraint removes breaks a fit rule. Thus a constraint removes only the designs that the check also refuses. The option `derive: false` gives the space with no constraint from the rules.

### The limits of the site

The option `site` gives the site and its fixed machines. Then the rules of the site lower the max of the copies. Each limit has its reason in `limits`.

| Rule | Free count | Each new machine takes |
| --- | --- | --- |
| `room-places` | the free places of the rooms | one place |
| `circuit-plugs` | the free sockets of the circuits | the min count of its power supplies |

Each new machine goes to one room and one circuit. When the new machines need more than the free count, a room or a circuit gets more than it has. Thus a count above the limit breaks the rule at each placement. A full room or circuit adds 0 to the free count.

```ts
const made = designSpace(catalog, { site: { site, fixed } });
made.value.limits; // [{ rule: "room-places", free: 2, each: 1, max: 2 }, ...]
```

A property test over random sites holds two claims. First, a count above the max breaks the rule of the limit, with each placement. Second, `fill` places the max with no break of these rules, when no room or circuit is already full. A site with no room for one copy gives a problem. Only a rule in the list `siteRules` gives a limit.

### The check of a config

`designOf` makes the design of a config. The new machines get the ids `new-1`, `new-2` and on, and the option `prefix` changes the start of the id. The rule of the placement puts each new machine on the site:

- `fill` takes the first room with a free place and the first circuit with a free socket.
- `spread` takes the room with the most free places and the circuit with the most free sockets.

When no room or circuit is free, both rules take the first one. The rules of the site then refuse the design. `checkDesignConfig` applies the fit rules to one copy of the new machine and the rules of the site to the whole site. The verdict is `fits` only when each finding fits.

### The split of the work

The option `split` gives the range of the units of each work class on the new machine. Each range is one stage of the space, after the slots. The min of a range can be 0. Thus a search finds the split of the new machine between the work classes and the CI jobs.

```ts
const work = [
  { id: "session", threads: 1, memory: 4 },
  { id: "service", threads: 2, memory: 8 },
];
const made = designSpace(catalog, { site: { site, fixed }, work, split: [{ class: "session", min: 0, max: 8 }, { class: "service", min: 0, max: 2 }] });
```

- `designOf` gives each new machine the work lines of the config. A count of 0 gives no work line.
- The space keeps the work classes in its field `work`. Thus `checkDesignConfig` and a search read the same classes without the option `work`.
- A range of a class that the option `work` does not have is a problem. A class with two ranges and a range that is not whole numbers from 0 are problems too.
- Without a split, the space has no stage of work, and it is the same space as before.
- The field `demand` of a work class gives the units that the site needs. Its rule `demand-<id>` is a hard constraint of the check and of a search. Thus a search keeps only the splits that hold each demand.

### A sweep of the designs

`sweepDesigns` evaluates each config of a grid or of a seeded sample of the space. It uses `sweep` of `@mark1russell7/strategy-search`, and gives one plain row for each design.

```ts
import { sweepDesigns } from "@mark1russell7/cluster-design";

const swept = sweepDesigns(made.value, { catalog, site, fixed }, { enumerate: { mode: "sample", n: 200, seed: "my sweep" } });
if (!swept.ok) throw new Error(swept.problems.join("
"));
swept.value.run.rows.filter((row) => row.front); // the designs on the Pareto front
```

- The hard constraints are the fit rules of the new machine and the rules of the site, from `checkDesignConfig`. A row that breaks a rule has the status `breaks`, and `breaks` names each rule as `<machine>:<rule>` or `<key>:<rule>`.
- A rule without a read gives no value to each objective. Thus the row has the status `unread`, and `unread` names each rule without a read. A rule without a read does not give a pass.
- The Pareto rank is over the rows that keep each rule. The rows of the front have the rank 1.
- The id of the run holds a hash of the catalog, the site, the fixed machines and the options. Thus another input gives another run.

| Objective | Goal | Measure of the site |
| --- | --- | --- |
| `runner-slots` | max | `runner-slots`: the CI jobs at one time |
| `power` | min | `power`: the most power from the wall |
| `idle-cost` | min | `idle-cost`: the cost of the electricity for a month at idle |
| `noise` | min | `noise` of the loudest room |

The option `objectives` gives other objectives, each with a name, a goal and the id of a measure. The default measures include `siteWorkMeasures` of the work classes. `workObjectives(work)` gives the objective `work-<id>` with the goal `max` for each class. With `runner-slots`, it gives the front of the work classes and the CI jobs. 

A measure of a circuit or a room gives the worst value of its keys. The worst value is the max for the goal `min`, and the min for the goal `max`. The size of a job, the reserve of a machine and the load limits go to the check and to the measures.

A property test over random samples holds that each row has the verdict of `checkDesignConfig`.

### A genetic search of the designs

`evolveDesigns` searches the space with `evolve` of `@mark1russell7/strategy-search`, a genetic search (NSGA-II). Use it when a sample finds few designs near the front.

```ts
import { evolveDesigns } from "@mark1russell7/cluster-design";

const evolved = evolveDesigns(made.value, { catalog, site, fixed }, { seed: "my search", evaluations: 400 });
if (!evolved.ok) throw new Error(evolved.problems.join("\n"));
evolved.value.run.rows.filter((row) => row.front); // the designs on the Pareto front
```

- Each design gets the evaluation of `sweepDesigns`: the same check, the same measures and the same objectives. Thus a sweep and a genetic search of one input have the same `evaluator`, and their rows compare.
- The options `population` (default 40), `mutation` and `crossover` go to `evolve`. A bad option gives a problem, not a throw.
- Each row has the field `generation`. The first population is generation 0.
- The run stops when it used each evaluation, or when 20 generations in a row made no new design.

The script `scripts/study-evolve.ts` compares the genetic search with a seeded sample on the sample site. The workflow `study.yml` starts it, and its artifact holds the record.

## The cost of a design

The cost of a design has two parts: the price of the parts to buy, and the cost of the electricity over a horizon. The option `cost` holds the input of the cost. The measures of a machine, the measures of a site and a sweep take this option.

| Option | Default | Value |
| --- | --- | --- |
| `prices` | no price | A price list `prices/1`: the price of each part in USD, and the source of the price. |
| `stock` | no part | The spare parts of the user, as part lines. |
| `owned` | no machine | The ids of the machines that the user owns already. |
| `horizon` | 36 months | The time of the cost of the electricity, as an amount of time. |
| `busy` | 1 | The share of the time that each machine takes its most power, from 0 to 1. |

`readPrices` reads a price list from data. The price list is input data. For example, `bestOffer` of `@mark1russell7/market` gives the price of a part. This package reads no seller.

```ts
import { measureSite, readPrices, SITE_COST_MEASURES } from "@mark1russell7/cluster-design";

const prices = readPrices(data); // the price list as data
if (!prices.ok) throw new Error(prices.problems.join("
"));
const cost = { prices: prices.value, stock: [{ part: "ram-2x16", count: 2 }], owned: ["node-1"], busy: 0.3 };
const values = measureSite(site, machines, catalog, { cost, measures: SITE_COST_MEASURES });
```

A part of the price list or of the stock that is not in the catalog is a problem. Two prices of one part are a problem. An owned id that is not a machine of the design is a problem. A busy share outside 0 to 1 is a problem.

### The purchase

The purchase takes the parts from a pool. The machines in `owned` need no part. The lines of the other machines make one group for each part.

The count to buy is the count of the group less the stock, and not less than 0. A part costs its price times the count to buy. A part with no count to buy needs no price. A part to buy with no price gives no purchase, and the detail names the part.

### The measures of the cost

| Measure | Level | Unit | Value |
| --- | --- | --- | --- |
| `price` | machine | USD | The sum of the count times the price of each line of the machine. |
| `purchase` | site | USD | The price of the parts to buy. |
| `energy-cost` | site | USD | `horizon` in months, times `idle-cost` plus `busy` times the difference of `cost` and `idle-cost`. |
| `total-cost` | site | USD | `purchase` plus `energy-cost`. |
| `slot-cost` | site | USD | `total-cost` divided by `runner-slots`: the cost of one CI job slot over the horizon. A site with no slot gives no value. |

The measure of a machine is in `MACHINE_COST_MEASURES`, and the measures of a site are in `SITE_COST_MEASURES`. The default busy share of 1 makes `energy-cost` a bound: each machine takes its most power at each hour. A property test holds that the purchase equals plain arithmetic over random designs, stock and prices.

In a sweep, the default measures include the cost measures. Thus an objective can read `total-cost` or `slot-cost`. The fixed machines stand on the site already, so the default `owned` of a sweep is the fixed machines. A part to buy with no price makes the row `unread`, and `unread` names the measure as `site:total-cost`.

## Backup power

A **backup record** has the loads and the sources of the backup power of a site. A load is a device that needs power when the power of the wall stops, for example a modem, a router or a phone. A source is a battery that carries some of the loads, for example a UPS, a DC battery or a power bank. The record is input data. This package has no backup record of its own.

| Record | Fields |
| --- | --- |
| backup | `format` (`backup/1`), `loads` and `sources` |
| load | `id`, `low` (W, the power at its low end), `high` (W, its most power), `plugs` (the plugs that the load takes) and `charge` (Wh, the battery of the load, if it has one) |
| source | `id`, `need`, `rated` (W), `outputs` (the plugs of its outputs), `carries` (the ids of its loads), and `energy` (Wh) or `capacity` (`charge` in mAh and `voltage` in V) |
| source, optional | `usable` (the share of the energy that reaches the loads), `ownUse` (W, the power that the source uses itself), `points` (two runtime points of the maker), `continuousShare` and `price` (USD) |

`readBackup` reads a backup record from data. An amount with a unit of a different kind is a problem, for example a load in watt-hours.

```ts
import { checkBackup, measureBackup, readBackup } from "@mark1russell7/cluster-design";

const backup = readBackup(data); // the backup record as data, from a private file
if (!backup.ok) throw new Error(backup.problems.join("\n"));

const check = checkBackup(backup.value); // the findings of each source
const measures = measureBackup(backup.value); // the sources after the calibration, and the value of each measure
```

### The calibration

The model of a source is `t = 60 E u / (p + i)`. A source holds `t` minutes at the load `p` watts. `E` is the energy of its battery in watt-hours, `u` is its usable share and `i` is its own use in watts. Two runtime points of the maker, `(p1, t1)` and `(p2, t2)` with `p1 < p2`, give the two values:

- The own use is `i = (t2 p2 - t1 p1) / (t1 - t2)`, and not less than 0.
- The usable share is `u = t1 (p1 + i) / 60 / E`.

The energy comes from the capacity when the source gives no energy: the charge in ampere-hours times the voltage. A value of the input comes before a value of the calibration. The field `basis` of each source tells where each of the three values comes from: `input`, `capacity` or `points`. A property test holds that the calibration gives back the values of the model.

### The rules of backup power

| Rule | The sentence that it holds |
| --- | --- |
| `source-load` | The most power of the carried loads is not more than the load limit of the source. |
| `source-plugs` | The source has an output for a plug of each carried load. |
| `usable-share` | The usable share of the battery is more than 0 and not more than 1. |

The rule `source-load-low` (`SOURCE_LOAD_LOW`) holds that the power of the loads at their low end is not more than the load limit. It is not in `BACKUP_RULES`. Give it in the option `rules` of `checkBackup`. A source that breaks `source-load` and keeps this rule fits only while the loads stay low.

The load limit of a source is its rated power times its continuous share. The default share is 0.8, so the rated power is 1.25 times the load. A source that gives its rated power for hours, for example a power bank, has the share 1. The option `continuousShare` sets the share of each source that does not give it.

### The measures of backup power

| Measure | Unit | Value |
| --- | --- | --- |
| `load-low` | W | The sum of the `low` of the carried loads. |
| `load-high` | W | The sum of the `high` of the carried loads. |
| `limit` | W | `rated` times the continuous share. |
| `ceiling-high` | min | `energy` over `load-high`, times 60. All of the energy reaches the loads, so no source holds longer. |
| `ceiling-low` | min | `energy` over `load-low`, times 60. |
| `minutes-high` | min | The estimate: `energy` times `usable`, over `load-high` plus `ownUse`, times 60. |
| `minutes-low` | min | The estimate at `load-low`. |
| `charge` | Wh | The sum of the `charge` of the carried loads. |
| `charges-ceiling` | count | `energy` over `charge`: the most full charges of the batteries of the loads. |
| `charges` | count | The estimate: `energy` times `usable`, over `charge`. |
| `price-per-minute` | USD/min | `price` over `ceiling-high`. |
| `price-per-charge` | USD/{charge} | `price` over `charges-ceiling`. |
| `rank-by-minutes` | {rank} | 1, plus the other sources of the need with a higher `ceiling-high`. |
| `rank-by-charges` | {rank} | 1, plus the other sources of the need with a higher `charges-ceiling`. |

Each unit is a unit of `@mark1russell7/quantity`. A unit in braces, as `{rank}`, is a count with a name.

A rank compares the sources of one need. Only a source that keeps the rule `source-plugs` gets a rank, and only these sources count. A source with no rank gets the text `none`. Equal scores get the same rank. The rank by minutes uses the ceiling, because the ceiling needs no runtime points.

A property test holds the rank against the measure `ceiling-high`. Two more hold that the order of the input and the scale of the energy change no value.

A measure that the program cannot give has no value. Its field `detail` tells the reason, with each cause of the error. For example, a source with no usable share has no estimate.

## Units

Each amount field of `PART_CLASSES` names the unit that the rules read. `designTree` converts each amount to that unit with `valueIn` of `@mark1russell7/quantity`, before the evaluation. Thus a case with a cooler height of 16 cm and a cooler of 155 mm fit.

Vex has no domain of amounts with units yet. When it gets one, the rules can read the amounts directly.

## Development

```sh
pnpm typecheck
pnpm test
```

The tests use the parts of `src/sample.ts`. The parts are generic, and no part names a maker. Property tests with `fast-check` hold three laws of the formulas. These are the noise of equal sources, the order of the runner slots and the power from the wall. The entry `@mark1russell7/cluster-design/sample` gives them to the demo of the site.
