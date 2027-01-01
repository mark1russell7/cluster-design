# @mark1russell7/cluster-design

## 0.6.4

### Patch Changes

- 067ef78: `readTypedPart` uses `definedFields` of `@mark1russell7/system-stack`, and its own copy is gone. The results are the same.

## 0.6.3

### Patch Changes

- 8fdf46f: The function `runnerSlots` gives the CI jobs that a machine runs at one time from plain numbers: the size of a job, the machine, its reserve and its other work. It is the rule of the program `RUNNER_SLOTS`, also for the memory alone or the threads alone. The new entry `/slots` has it with no other module.

## 0.6.2

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 0.6.1

### Patch Changes

- 786f78c: The declarations of the build mark each exported name with `export`, because the new version of the build tool prints them so. The API is the same.

## 0.6.0

### Minor Changes

- dc35ee1: A board has the form of its memory slots, and a memory kit has the form of its module. The rule `memory-form` refuses a laptop module in a desktop board. The schema `knownPartSchema` reads a part with unknown fields, and the function `readTypedPart` reads one typed line, such as "2x 16 GB DDR5". Breaking: a board and a memory kit need the new field.
