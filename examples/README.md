# RL Studio examples

These are the examples on the home page. The site uses the `Complete project.json` in each folder. After changing one, run `node scripts/examples.cjs`.

`FrozenLake/` and `CartPole/` contain 14 algorithms, one per folder. Each part can be imported on its own, following the same steps described below for Go2.

`Go2-Fall-Recovery/` contains the project of the Go2 robot that gets back up after a fall. Each part can be imported on its own.

| Folder | Environment |
| --- | --- |
| `Go2GetupCfg` | Training with nominal dynamics (Priv) |
| `Go2GetupDRCfg` | Training with randomized dynamics (DR) |
| `Go2GetupDRGentleCfg` | Training with randomized dynamics and gentler movements (DRGentle) |
| `Go2GetupEvalCfg` | Evaluation on test poses |

## All at once

Press **Import** on the home page, then choose `Complete project.json`. It contains the four environments with their examples and diagrams.

## One piece at a time

Create an empty project with **300** steps. Then, from only one of the four folders and in this order:

1. **Reset**: open the Reset tab, press **Import** at the top and choose `reset.json`.
2. **Step**: open the Step tab, press **Import** again and choose `step.json`.
3. **Example**: in the Example tab, press **Import** and choose one file at a time from `example/`.
4. **UML**: in the UML tab, press **Import** and choose one file at a time from `uml/`. The file name becomes the diagram name.

Import Reset and Step before Example. The example uses their variables and is rejected if they are missing.

## Only in the complete project

- The Priv example about the end of the episode, which starts at step 291. Example import only accepts episodes that start from the reset.
- The block layout in the Reset and Step diagrams.

In the separate examples, the episode description is in the Reset note.
