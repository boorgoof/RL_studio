// Method names and call order checked in December 2026 against the Gymnasium and Isaac Lab main branches.
// Row: name, type, attributes, methods, parent index, relation, file.
const umlPresets=[
  {id:"gym",group:"Gymnasium",name:"Gymnasium environment",
    note:`# You write
- **__init__** — Define \`action_space\` and \`observation_space\`.
- **reset** — Start an episode and return \`obs, info\`.
- **step** — Apply one action and return the five values.
# Call order
1. Your loop calls **reset()** once per episode.
2. Your loop calls **step(action)**.
3. Repeat until \`terminated\` or \`truncated\` is True.
# Good to know
- Call \`super().reset(seed=seed)\` first in **reset**, so that \`self.np_random\` is seeded.
- \`terminated\` means the task ended. \`truncated\` means it was cut short, usually by \`TimeLimit\`.
- **_get_obs** and **_get_info** are a common convention, not part of the Gymnasium API.
- **render** and **close** are optional.`,
    rows:[
      ["Env","abstract class","action_space\nobservation_space\nmetadata\nrender_mode\nspec\nnp_random","reset(*, seed=None, options=None) → obs, info\nstep(action) → obs, reward, terminated, truncated, info\nrender()\nclose()","","","gymnasium/core.py"],
      ["MyEnv","your class","action_space\nobservation_space\nstate","__init__(render_mode=None)\nreset(*, seed=None, options=None)\nstep(action)\nrender()\nclose()\n_get_obs()\n_get_info()","0","extends","my_env.py"]
    ]},
  {id:"wrappers",group:"Gymnasium",name:"Gymnasium wrappers",
    note:`# You write
- **observation()** — Extend \`ObservationWrapper\`.
- **reward()** — Extend \`RewardWrapper\`.
- **action()** — Extend \`ActionWrapper\`.
# Call order
1. Your loop calls \`step(action)\` on the outer wrapper.
2. **action()** changes the action.
3. The inner environment runs \`step\`.
4. **observation()** or **reward()** changes the result.
# Good to know
- You usually write only one of these methods per wrapper.
- A wrapper is also an \`Env\`, so wrappers can be stacked.
- Extend \`Wrapper\` directly to change \`step\` or \`reset\` themselves.
- \`gymnasium.make()\` adds \`TimeLimit\` when \`max_episode_steps\` is set. It usually sets \`truncated\`.`,
    rows:[
      ["Env","abstract class","action_space\nobservation_space","reset(*, seed=None, options=None)\nstep(action)\nrender()\nclose()","","","gymnasium/core.py"],
      ["Wrapper","class","env\nunwrapped","reset(*, seed=None, options=None)\nstep(action)\nget_wrapper_attr(name)","0","extends","gymnasium/core.py"],
      ["ObservationWrapper","abstract class","","observation(observation)","1","extends","gymnasium/core.py"],
      ["RewardWrapper","abstract class","","reward(reward)","1","extends","gymnasium/core.py"],
      ["ActionWrapper","abstract class","","action(action)","1","extends","gymnasium/core.py"],
      ["TimeLimit","class","max_episode_steps","reset(*, seed=None, options=None)\nstep(action)","1","extends","gymnasium/wrappers/common.py"]
    ]},
  {id:"mujocoenv",group:"MuJoCo",name:"MuJoCo environment (Gymnasium)",
    note:`# You write
- **__init__** — Pass \`model_path\` and \`frame_skip\` to \`super().__init__\`.
- **step** — Simulate, then compute the results.
- **reset_model** — Set the initial pose and return the observation.
# Inside step(action)
1. \`do_simulation(action, frame_skip)\`
2. Read the new state from \`self.data\`.
3. **_get_obs()** and **_get_rew()**
4. Return the five values.
# Inside reset()
1. \`mj_resetData\` clears the simulation.
2. **reset_model()** calls \`set_state(qpos, qvel)\`.
3. **_get_reset_info()** builds \`info\`.
# Good to know
- Do not override \`reset\`. \`MujocoEnv\` calls **reset_model** for you.
- \`MjModel\` holds constants from the XML file. \`MjData\` holds the state that changes.
- **_get_obs** and **_get_rew** are a convention.`,
    rows:[
      ["Env","abstract class","action_space\nobservation_space","reset(*, seed=None, options=None)\nstep(action)\nrender()\nclose()","","","gymnasium/core.py"],
      ["MujocoEnv","abstract class","model\ndata\nframe_skip\ndt\ninit_qpos\ninit_qvel","reset(*, seed=None, options=None)\ndo_simulation(ctrl, n_frames)\nset_state(qpos, qvel)\nstate_vector()\nget_body_com(body_name)","0","extends","gymnasium/envs/mujoco/mujoco_env.py"],
      ["MyRobotEnv","your class","observation_space","__init__(**kwargs)\nstep(action)\nreset_model()\n_get_obs()\n_get_rew(x_velocity, action)\n_get_reset_info()","1","extends","my_robot_env.py"],
      ["MjModel","data","nq, nv, nu\nopt.timestep\nactuator_ctrlrange","MjModel.from_xml_path(path)","1","model","mujoco"],
      ["MjData","data","time\nqpos, qvel\nctrl\nxpos\nsensordata","MjData(model)","1","data","mujoco"]
    ]},
  {id:"mujoco",group:"MuJoCo",name:"MuJoCo Python API",
    note:`# You write
- **reset**, **step**, **observe** — Plain MuJoCo has no environment class. These names are examples.
# Reset
1. \`mj_resetData(model, data)\`
2. Write \`data.qpos\` and \`data.qvel\`.
3. \`mj_forward(model, data)\`
# Step
1. Write \`data.ctrl\`.
2. \`mj_step(model, data)\`, once per physics substep.
3. Read the new state from \`data\`.
# Good to know
- \`mj_forward\` updates derived quantities, such as \`xpos\`, without advancing time.
- \`MjModel\` holds constants. \`MjData\` holds the state.`,
    rows:[
      ["MySimulation","your class","model\ndata","reset()\nstep(ctrl)\nobserve()","","","simulation.py"],
      ["MjModel","data","nq, nv, nu\nopt.timestep","MjModel.from_xml_path(path)","0","model","mujoco"],
      ["MjData","data","time\nqpos, qvel\nctrl\nxpos\nsensordata","MjData(model)","0","data","mujoco"],
      ["mujoco functions","function","","mj_resetData(model, data)\nmj_forward(model, data)\nmj_step(model, data)","0","calls","mujoco"]
    ]},
  {id:"isaacmanager",group:"Isaac Lab",name:"Isaac Lab manager-based",
    note:`# You write
- **A configuration** — See the preset Isaac Lab manager-based configuration.
- **Term functions** — Take \`env\` and return one value per environment.
# Inside step(action)
1. \`action_manager.process_action\`
2. Repeat \`decimation\` times: \`apply_action\`, \`sim.step\`, \`scene.update\`.
3. \`termination_manager.compute\`
4. \`reward_manager.compute\`
5. \`_reset_idx\` for finished environments
6. \`command_manager.compute\`
7. \`event_manager.apply\` for interval events
8. \`observation_manager.compute\`
# Good to know
- You usually do not write \`reset\` or \`step\`.
- Finished environments reset inside \`step\`. Do not call \`reset()\` for each episode.
- Observations come after the reset, so finished environments return the first observation of the next episode.
- \`ManagerBasedRLEnv\` also inherits from \`gymnasium.Env\`.`,
    rows:[
      ["ManagerBasedEnv","class","cfg\nscene\nsim\nnum_envs\nstep_dt","reset(seed, env_ids, options)\nload_managers()\nclose()","","","isaaclab/envs/manager_based_env.py"],
      ["ManagerBasedRLEnv","class","episode_length_buf\nreset_terminated\nreset_time_outs\nmax_episode_length","step(action) → obs, reward, terminated, truncated, extras\n_reset_idx(env_ids)\nload_managers()","0","extends","isaaclab/envs/manager_based_rl_env.py"],
      ["ActionManager","class","action\nprev_action","process_action(action)\napply_action()","1","action_manager","isaaclab/managers/action_manager.py"],
      ["ObservationManager","class","active_terms\ngroup_obs_dim","compute()\ncompute_group(group_name)","1","observation_manager","isaaclab/managers/observation_manager.py"],
      ["RewardManager","class","active_terms","compute(dt)","1","reward_manager","isaaclab/managers/reward_manager.py"],
      ["TerminationManager","class","terminated\ntime_outs\ndones","compute()","1","termination_manager","isaaclab/managers/termination_manager.py"],
      ["EventManager","class","available_modes","apply(mode, env_ids, dt)","1","event_manager","isaaclab/managers/event_manager.py"],
      ["CommandManager","class","active_terms","compute(dt)\nget_command(name)","1","command_manager","isaaclab/managers/command_manager.py"],
      ["CurriculumManager","class","active_terms","compute(env_ids)","1","curriculum_manager","isaaclab/managers/curriculum_manager.py"]
    ]},
  {id:"isaacconfig",group:"Isaac Lab",name:"Isaac Lab manager-based configuration",
    note:`# You write
- **MyTaskEnvCfg** — Collects every group of the task.
- **Group classes** — One term for each observation, reward or event.
- **my_reward** — The function a term calls.
# From configuration to step
1. Each group becomes a manager when the environment starts.
2. The manager reads \`func\`, \`params\` and \`weight\` from each term.
3. During \`step\`, the manager calls **my_reward(env, …)**.
4. Rewards are multiplied by \`weight\` and \`step_dt\`.
# Good to know
- \`time_out=True\` on a termination reports \`truncated\` instead of \`terminated\`.
- Event modes: \`startup\` runs once, \`reset\` for finished environments, \`interval\` during episodes.
- The names in pink are examples.`,
    rows:[
      ["ManagerBasedEnvCfg","config","sim\nscene\ndecimation\nobservations\nactions\nevents","","","","isaaclab/envs/manager_based_env_cfg.py"],
      ["ManagerBasedRLEnvCfg","config","episode_length_s\nrewards\nterminations\ncommands\ncurriculum","","0","extends","isaaclab/envs/manager_based_rl_env_cfg.py"],
      ["MyTaskEnvCfg","your config","scene: MySceneCfg\nobservations: ObservationsCfg\nactions: ActionsCfg\nrewards: RewardsCfg\nterminations: TerminationsCfg\nevents: EventCfg","__post_init__()","1","extends","my_task_env_cfg.py"],
      ["MySceneCfg","your config","robot\nterrain\nsensors","","2","scene","my_task_env_cfg.py"],
      ["ObservationsCfg","your config","policy: ObservationGroupCfg\nterm: ObservationTermCfg(func, params, noise, scale)","","2","observations","my_task_env_cfg.py"],
      ["ActionsCfg","your config","term: ActionTermCfg(asset_name)","","2","actions","my_task_env_cfg.py"],
      ["RewardsCfg","your config","term: RewardTermCfg(func, weight, params)","","2","rewards","my_task_env_cfg.py"],
      ["TerminationsCfg","your config","term: TerminationTermCfg(func, params, time_out)","","2","terminations","my_task_env_cfg.py"],
      ["EventCfg","your config","term: EventTermCfg(func, mode, params)","","2","events","my_task_env_cfg.py"],
      ["my_reward","your function","","my_reward(env, …) → Tensor [num_envs]","6","func","mdp/rewards.py"]
    ]},
  {id:"isaacdirect",group:"Isaac Lab",name:"Isaac Lab direct",
    note:`# You write
- **_get_observations**, **_get_rewards**, **_get_dones** — What the agent sees, earns and when it stops.
- **_pre_physics_step**, **_apply_action** — How actions reach the robot.
- **_setup_scene**, **_reset_idx** — The scene and its initial state.
# Inside step(action)
1. **_pre_physics_step(actions)**, once
2. Repeat \`decimation\` times: **_apply_action**, \`sim.step\`, \`scene.update\`.
3. **_get_dones**
4. **_get_rewards**
5. **_reset_idx** for finished environments
6. \`event_manager.apply\` for interval events
7. **_get_observations**
# Good to know
- Do not override \`step\`. \`DirectRLEnv\` calls your methods.
- **_get_dones** returns two tensors: \`terminated\` and \`time_out\`.
- In **_reset_idx**, call \`super()._reset_idx(env_ids)\` and reset only those environments.
- **_get_states** is only needed for an asymmetric critic.`,
    rows:[
      ["Env","abstract class","action_space\nobservation_space","reset(*, seed=None, options=None)\nstep(action)\nrender()\nclose()","","","gymnasium/core.py"],
      ["DirectRLEnv","abstract class","cfg\nscene\nsim\nnum_envs\nstep_dt\nepisode_length_buf\nreset_terminated\nreset_time_outs","reset(seed=None, options=None)\nstep(action) → obs, reward, terminated, truncated, extras","0","extends","isaaclab/envs/direct_rl_env.py"],
      ["MyTaskEnv","your class","actions\nrobot","_setup_scene()\n_pre_physics_step(actions)\n_apply_action()\n_get_observations() → dict\n_get_rewards() → Tensor\n_get_dones() → terminated, time_out\n_reset_idx(env_ids)\n_get_states()","1","extends","my_task_env.py"],
      ["DirectRLEnvCfg","config","sim\nscene\ndecimation\nepisode_length_s\naction_space\nobservation_space\nstate_space\nevents","","1","cfg","isaaclab/envs/direct_rl_env_cfg.py"],
      ["MyTaskEnvCfg","your config","robot_cfg\nreward scales","","3","extends","my_task_env_cfg.py"]
    ]}
];
// Notes use a small subset of Markdown: # heading, 1. step, - item, `code` and **your code**.
function noteText(text){
  return esc(text).replace(/\*\*(.+?)\*\*/g,'<code class="own">$1</code>').replace(/`(.+?)`/g,"<code>$1</code>");
}
function noteHtml(note){
  let html="", list="";
  const close=()=>{if(list)html+="</"+list+">";list=""};
  for(const line of note.split("\n").map(l=>l.trim()).filter(Boolean)){
    const [,mark,text]=/^(#+|-|\d+\.)\s+(.*)$/.exec(line)||[null,"",line];
    const tag=mark==="-"?"ul":/^\d/.test(mark)?"ol":"";
    if(tag!==list){close();if(tag)html+="<"+tag+">";list=tag}
    if(tag){
      const [name,...rest]=text.split(" — ");
      html+="<li>"+(rest.length?"<b>"+noteText(name)+"</b><span>"+noteText(rest.join(" — "))+"</span>":"<span>"+noteText(text)+"</span>")+"</li>";
    }else html+=mark?"<h4>"+noteText(text)+"</h4>":"<p>"+noteText(line)+"</p>";
  }
  close();
  return html;
}
let umlNoteOpen=innerWidth>=1000;
function toggleUmlNote(open=!umlNoteOpen){
  umlNoteOpen=open;
  $("#umlNote").hidden=!open;
  $("#umlNoteButton").setAttribute("aria-expanded",open);
  fitUml(false);
}
function presetOptions(){
  const groups=[...new Set(umlPresets.map(p=>p.group))];
  return '<option value="">Blank diagram</option>'+groups.map(g=>`<optgroup label="${g}">`+
    umlPresets.filter(p=>p.group===g).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("")+"</optgroup>").join("");
}
