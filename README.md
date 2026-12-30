# RL Studio

RL Studio is a visual editor for designing and understanding reinforcement learning environments. Follow an episode from reset to the last step and see how the agent's actions change the state of the environment.

- **Episode** shows the flow between environment and policy.
- **Reset and Step** describe variables, dimensions, formulas and code references.
- **Example** shows the values of an episode and the algorithm's calculations alongside the diagram.
- **UML** shows classes and their relationships.

## Getting started

Use the [online version](https://boorgoof.github.io/RL_studio/), no account needed. Or install your own copy:

```bash
git clone https://github.com/boorgoof/RL_studio.git
```

Open `index.html` in your browser, or run `./run.sh` on Linux and macOS. Nothing else is required. The home page offers three examples: FrozenLake and CartPole, each with 14 algorithms from value iteration to REINFORCE, and Go2 Fall Recovery for robotics. Open one, or create a project from scratch.

The example files are in [`examples/`](examples/). After changing them, run `node scripts/examples.cjs` to update the copies used by the site.

Projects stay in your browser. Use **Export** to save a JSON copy and **Import** to open it on another device or share it.

## Optional cloud sync

The online version does not offer accounts. In your own copy, you can enable Google sign-in and sync across devices with your own Supabase project by following the [cloud guide](docs/cloud.md). If you open that copy to other people, you are responsible for handling their data.

[Editor guide](docs/guide.md)

## Before contributing

After cloning, run `node scripts/install-hooks.cjs` to check for credentials before each commit. Read the [security notes](SECURITY.md) before setting up the cloud.

## License

You can use, modify and redistribute RL Studio under the [MIT License](LICENSE). Third-party components in `assets/` keep their own licenses.
