# RL Studio guide

[Main page](../README.md)

## Create a project without writing code

1. In **My projects → New project** choose **Blank project** or an independent copy of any saved project. Set the step limit for the active environment. The reset is not counted.
2. Open **Reset** or **Step** and choose **Edit diagram → Add input**. Enter the name, the description and the data to show on the arrow. Choose **Inside the environment** for an internal parameter or **Outside the environment** for an external input. The connection is automatic.
3. **Edit diagram** opens the side panel. Drag an input in the list to reorder it or move it between inside and outside. Select it to show it, hide it, change its look or choose **Edit content**. Click the line, the tip or the text of an arrow to change its label. In Step the change applies to every step of the same environment. Reset has its own labels. You can clear the field and reopen it from the line. **Use automatic label** restores the computed labels. In Episode the thin arrows edit the matching connections in the detailed view, the large blue ones open Reset or Step. Reset and Step have separate layouts. All steps share the same layout. The diagram uses automatic columns and connections.
4. In **Reset** and **Step** use **Edit diagram → Observation and action format** to set the format of actions and observations. Open **Edit content** to find **Delete input**. In **Episode** use **Notes** next to the legend to write, read and edit notes.
5. In the standard blocks, enter the data in the variables table. The fields follow the order of the diagram. Each block shows its purpose first, then the rules and the code references. **+ Add purpose** adds a purpose when it is missing. For the data of a single run use **Example**.
6. Record an episode from **Episode → New example**. The **Example** tab is always available, even in empty environments. Use **New example** to record an episode or **Import** to load it from CSV or JSON. Title, algorithm and hyperparameters are optional. Write the hyperparameters as **γ=0.8, α=0.1**: they appear on a separate line under the title. Reset opens once the example is created. Use **Add step** to fill in the variables of the diagram, with the same editor the pencil opens. You can save an example that only has the Reset. The length of each example does not depend on the limit of the diagram. Select Reset for the initial values, or a row for the data after that action. The pencil on each row opens images, observations, values and notes. The pencil next to the title opens **Edit example**, where you change title, algorithm, hyperparameters and reason for the end. **Delete example** is there too. The numbered buttons at the top switch between recordings. New recordings are added at the end. Title, algorithm and length appear below the selector.
7. In guest mode, projects are saved in this browser. If the site offers **Sign in with Google**, you can use a separate library and find it again on another device. Wait for **Saved to cloud** before closing the tab. Use **Export → JSON** to keep or move a project and **Import** to reopen it. A JSON file contains data and layout. The editor does not run imported code.

## Several environments in one project

The logo opens your projects. Click the name of the environment to rename it. Enter confirms, Esc cancels. The arrow next to the name opens the menu to switch, create or duplicate an environment. Old links are converted into local copies, and the previous data is kept in the JSON under `beforeUnlink`.

## Blocks

Click a block to edit its quantities and values. Step has an optional transition rule. Reward accepts a single calculation or weighted terms. Select **2 cases** or **3 cases** in the calculation to insert a brace, and use Tab to move between placeholders. Expressions are text. In the other blocks, existing rules open from their title. The arrows change the order of the components. Save to confirm.

Reset and Step open at the width of the window. Scroll down to read all the data. Use **Fit to view** to see the whole diagram and **↔** to go back to the width of the window.

## How to read the reward

In the Reward block you can enter your own formula or, when the field is empty, choose **Use weighted sum with Δt**. In that case the site shows a legend and lets you try the contribution of one row with a sample value.

- **Rₜ** is the total reward of the step.
- **rᵢ** is the term in row i, before weighting.
- **wᵢ** is the weight of the same row.
- **Δt** is the length of the control step. It is read from the physics time step and the decimation in the transition, or from the control frequency in Hz. Without this data it stays symbolic.

For Go2, Δt is 0.02 s. If standing is 1 and its weight is 2, the contribution to the reward is 0.04. The simulator is not run.

## From the episode to the step

1. In **My projects** choose **New project**, open an existing one or import a JSON file. The three-dot menu lets you rename, duplicate, export or delete a project.
2. **Episode** shows the configured limit. For Go2 it is at most 300 steps (6 seconds at 50 Hz), not counting the reset. Type the number in the Step bar and press Enter, or click Step. The gap in the middle selects the number field. Use the arrows for the previous or next step. In **Manage steps** use **Add step** and then **Save limit** to add a step. To delete a step, enter its number and press **Delete step**. Use **Select a range** to delete more than one. The following steps move up together with their notes. **Undo** restores the deleted step. Lowering the limit hides the later steps without deleting them. In **Example**, open the pencil of the row and choose **Delete step** to change only the recording.
3. Click the **reset** arrow to define initial conditions, parameters, dataset, simulator, initial state, observation and info.
4. Click a **step** arrow. The yellow action enters the purple environment. The blue block describes how the state changes between the two green blocks. Below you find observation, reward, end conditions and info.
5. Click the blocks to fill in variables, descriptions and formulas. The sizes of observation and action are the sum of the sizes of their components. The π symbol opens the policy. The green circles of the episode open the states.
6. Open a symbol in **Episode** or a block in **Step**. For repeated data choose **All steps** to update the steps that use the shared values, or **Only Step** followed by the number to change a single one. With **Step range** choose the first and last step to include. The block is copied into the range as a local edit. For State, **Use the same state before and after the step** applies the same definition to both sides. Turn it off to change only the selected side. The save button tells which states are affected. The final state of a step is always the initial state of the next one. On a range from 2 to 4, both sides cover s₁ to s₄, inputs only s₁ to s₃, outputs only s₂ to s₄. The values recorded in Example stay independent. You can revert the whole operation with **Undo**. To delete an input, open **Edit content → Delete input** and confirm. **Undo** restores the block and its arrow.
7. Drag the background to move around. To zoom, use the wheel in Episode, Ctrl + wheel in Reset and Step, two fingers, or the controls at the bottom. Esc goes back to the episode and then to the projects.

**Export** saves the project as JSON or the current diagram as PNG. In guest mode, autosave uses the localStorage of the current browser. If you move the files, change browser or clear the site data, you may lose access to your local projects. Keep a JSON copy.

The project menu also opens the separate **Free diagrams** of the first version. The first time you open it, the episode view picks up the main blocks that already exist. Later changes in the two editors are independent.

## Go2 example

In the **Go2 Fall Recovery** project, open the menu next to the name of the environment. Each configuration is an independent copy that you can edit. **Episode → Notes** gives the purpose of the task and the code references.

| Environment | Reset | During the step |
| --- | --- | --- |
| Go2GetupCfg | Pose on the ground or random fall | PPO training. Priv and Sym differ in the inputs of the critic. |
| Go2GetupDRCfg | Adds random friction, mass, torque and delay | The joints receive a command delayed by 0–3 steps. |
| Go2GetupDRGentleCfg | Same as DR | Weights of the speed and impact penalties multiplied by 10. |
| Go2GetupEvalCfg | The evaluator writes the poses after the reset | 300 steps with fixed weights. The reward is computed and discarded. |

The [task registration](https://github.com/boorgoof/go2_fall_recovery/blob/9fae27a/getup/__init__.py) assigns a configuration to each task before creating the environment. Stand and Settle are used to prepare the data. Play is a way of running a policy. In **Edit diagram → Observation and action format → Policy feedback** you can choose whether the diagram shows the training feedback. This option changes the drawing and does not start Isaac Lab.

The Go2 diagram summarizes the `Getup-Go2-Priv` training configuration with `Go2GetupCfg` from [revision 9fae27a](https://github.com/boorgoof/go2_fall_recovery/tree/9fae27a). It is based on `getup/env_cfg.py`, `getup/mdp.py`, `getup/agent_cfg.py` and `configs/task.yaml`. The State table describes 37 physical components, with a quaternion Q for the base and q for the joint positions. The 42 components of Observation are the ones the actor observes. The privileged critic receives other signals. The formulas are editable notes and do not run calculations or simulations.

## From the diagram to the code

Use the references in each block to document the code. In the Go2 project, open **Episode → Notes** to follow the control loop.

In the Go2 repository, getup/\_\_init\_\_.py registers the Gymnasium tasks. getup/env_cfg.py defines the managers and getup/mdp.py contains the terms specific to the task. The simulation loop belongs to Isaac Lab, in manager_based_rl_env.py. To see how an episode is evaluated, compare configs/task.yaml, getup/success.py and evaluation/evaluate.py.

## Link a variable to the code

Open **Add variable source** under the variable. If a link already exists, click its type to edit it. **Unspecified** removes it when you save.

- **Instance attribute** for a value stored on an object, such as `FrozenLake` and `self.cell`. **Property** for a property exposed by a class, such as `BaseArticulationData.joint_pos`.
- **Function result** or **Method result** for a computed value. Give the module or class and the call. **Local variable** for a name inside a function.
- **Argument** for a value passed by the caller. **Config attribute** for a configuration field. **External parameter** for a value read from an external file, giving file and key.
- **Constant** for a value defined in the code. **Dataset field** for a field read from a dataset.

If several functions work together, enter the main one in **Function or method**. In **Code and data sources** add a row for each function involved, in call order. Describe its job in **Purpose**. For a function that computes a single reward term, use the source of that row directly.

## Origin of the data and UML

Each block lets you note who produces the data, how it is represented and where it is in the code. In Go2 the reference joint pose q₀ is in results/env/standing_reference.json, together with the joint order. The joint_pos value of a pose in the dataset is instead a measurement of the fallen configuration.

Open the UML page to manage several diagrams per environment. Select an element to edit it. Its reference points to the node above, and the relation reads from bottom to top. The diagram is manual documentation included in the JSON, with one reference per element.

## Policy in Step

The Policy block comes before Action and shows the decision based on the previous observation. Click the block, or π in Episode, to edit it. The red arrow shows the learning feedback. The Go2 actor only receives the observation.

## FrozenLake 4×4

Open **FrozenLake** from the examples on the home page. In the operating blocks, the **Function** section gives method, source file and results. In **Example** select a row of the timeline. With the pencil, choose **Environment view** for that step only. **None** removes the view, **Image** loads a picture and **Grid** shows an editable grid. For generic grids, separate cells with spaces and rows with a line break. You can use numbers or labels. **Edit grid** opens the grid directly. The highlighted cell depends on State. The ice is slippery: each move follows the chosen direction or one of the two perpendicular ones, with probability ⅓ each, and the episode lasts at most 100 moves. Each environment of the project is an algorithm, from Value iteration to REINFORCE. Choose the algorithm from the menu next to the name of the environment. Open **Calculation** in a row to see the formula with its numbers. The data can be edited. The Episode view keeps the general diagram even when an example is present.

In **Episode timeline** each entry of **Other info** has its own column. Scroll sideways to read them while the step stays visible. In the diagram below you can compare up to five steps side by side. The arrows and the selector change the active step. **Show values** switches between recorded values and symbols. The arrows adapt to the variables. The green branch shows the observations, the red one reward, T, tr and additional information. Select a value to highlight the row of that step without moving the page. The pencil only changes the data of the example. T and tr stand for termination and truncation (1 true, 0 false). A dash means missing data.

## Episode values and import

The table reads names, symbols, descriptions and sizes from the matching block of the diagram, including custom blocks. Recorded values are matched by category, variable name and order when names repeat. If you rename a variable after recording, restore the previous name to see the value again. The sum of the rewards is not discounted. A dash means that at least one numeric reward is missing.

In the **Example** tab press **Import** at the top. **Download CSV template** gives you the template for your environment. Select a CSV or JSON file and confirm with **Import**. The first data row is the Reset, with the initial state and no action or reward. In the following rows, action is required. Optional columns are state (the state after the action), reward, observation, note and the variable columns, such as obs.cell and action.direction. To add measurements for each action, use **Extra quantities → Add quantity** or import columns such as `measure.Speed (m/s)` and `measure.Error (rad)`, empty at Reset. In CSV, put vectors that contain commas in quotes. JSON accepts a list of objects with the same column names and can include vectors. In the Reset row it also accepts title, algorithm, parameters and end. Up to 500 steps plus the Reset are supported.

The home page offers three examples: FrozenLake, CartPole and Go2 Fall Recovery. Opening one adds an editable copy to My projects. Use **Export** to keep the whole project, including images. The local space available depends on the browser.

### Quantities in the timeline

The timeline shows the columns that have at least one value, zero included. Formulas without a value stay available in the editor. Observation and state describe the result of the action in the same row.

Open **Add step** or the pencil of a row. After the calculation of the algorithm you find **Extra quantities → Add quantity**. Enter the name, an optional formula and the value. After saving, reuse the same name in the other steps to fill the same column. The pencil in the header of an imported measurement lets you rename or delete it.

For each quantity you can enter an optional formula above the value. The math tools open when you select a field. Enter the result by hand. To delete the formula, clear the field and save.

### Values, vectors and formulas

Open a block in Reset or Step. **Value** holds a value for the whole block. Each variable also has its own **Value**, separate from its size or reward weight. The values of the diagram and those of an example are independent.

In **Example** open the pencil of the row. Click a value to enter a vector, a matrix, a tensor or a shape. Write the formula in **Formula (optional)**. The formulas also include argmax, sums, the Q update and gradients. The templates insert editable text at the cursor. They do not run calculations or check sizes.

To add subscripts or superscripts, select the text and press **x₂** or **x²**. **Indices** offers single characters. Roots, fractions and functions wrap the selected text. Press **Tab** to move to the next □ placeholder. **RL** collects formulas such as argmax and the Q update.

### Import Reset and Step

In **Episode**, **Reset** or **Step** press **Import** at the top. You can import two kinds of file.

- **RL Studio project (JSON)**. Copies Reset, Step or both from the environment you choose, with additional inputs and labels.
- **Block file (CSV or JSON)**. Start from the [CSV](../templates/reset-step-template.csv) or [JSON](../templates/reset-step-template.json) template, filled in with a CartPole example, or download the blocks of the environment with **Current blocks**. Edit the file and import it. Missing blocks and fields stay unchanged. If you list the variables of a block, the list replaces the current one.

In CSV each row is a variable. The section column is reset or step. The block column names the block, for example state, observation, action, reward or end. A row without a name describes the whole block. For rewards, the weight goes in weight. JSON also keeps functions, files and code references.

Before you confirm, the window tells you whether edits to individual steps will be replaced. Recorded examples do not change. **Undo** reverts the import.

### UML diagrams

Drag a box to move it: the arrows follow and the position is saved. **Arrange automatically** restores the automatic layout. Drag the background to move the diagram and use the wheel, or two fingers, to zoom, as in Episode. **Fit to view** shows all of it.

**New diagram → Start from** offers ready-made diagrams for Gymnasium (environment and wrappers), MuJoCo (Gymnasium environment and Python API) and Isaac Lab (manager-based, configuration and direct). Pink and the labels **your class**, **your config** and **your function** mark what you write. The other elements belong to the framework. **How to read** opens a panel that explains who calls the methods and in which order. Every diagram can be edited. Method names can change between versions, so compare them with the version you use.

In **UML**, choose **New diagram** to start an empty drawing or **Import** at the top to add a local file of up to 3 MB. Each import creates a separate diagram. The list shows all the diagrams of the environment. Your selection is kept when you reopen it. Rename the diagram with the pencil next to the title.

- PNG, JPEG and WebP are shown as zoomable images.
- [CSV](../templates/uml-template.csv) and [JSON](../templates/uml-template.json) create an editable diagram. Use unique names in the file. The optional parent field gives the name of the parent in the same file. You can import up to 500 elements at a time.

The images and classes of all diagrams are included in the project JSON. The number of images depends on the space available in the browser and, for accounts, on the limit of the [cloud library](cloud.md).

### Guided calculations in the examples

In **New example** or **Edit example** choose the algorithm. The editor of each step suggests the formula and the parameters. The gray hints are examples of the format. Values are only computed from the data you enter. In **Episode timeline → Calculation** open the result to see the formula with its numbers. The blue arrow of the step selects the row of the timeline and shows the view of the environment.

- Q-learning, SARSA and Expected SARSA support ε-greedy selection. Indices start at 0. With reward 1, α 0.1, γ 0.9, initial Q 0.2 and next values [0.2, 0.6], Q-learning gives target 1.54, error 1.34 and updated Q 0.334.
- For TD(0), TD(λ) and the semi-gradient methods, use the previous values, traces or weights. Vectors are JSON lists. TD(λ) uses accumulating traces.
- For Monte Carlo and REINFORCE, mark the terminal transition. The rewards recorded up to that point determine the return. You can also enter the G of the next step. For First-visit and Exploring Starts, mark repeated visits. REINFORCE uses a linear softmax with one row of weights per action.
- For Value iteration and Policy iteration, one step computes a Bellman update of a single state. For each action enter a list of triples [probability, reward, next V]. For a terminal outcome use a next V of 0.
- Each update is local. Enter the previous estimates, the features and the parameters of the model. α, γ and λ are suggested from the previous step. **Other algorithm** keeps manual quantities and formulas.

Check the calculations with `node tests/learning.cjs`.
