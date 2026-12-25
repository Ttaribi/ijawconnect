# Design skills

Third-party skills, copied in at a fixed version so they only change when someone updates them here.

| Skill | Use it for | Source | Version | License |
| --- | --- | --- | --- | --- |
| `impeccable` | Designing, critiquing and polishing screens, including iOS and Android | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | 4.13.20, `dfc1d23` | Apache 2.0 |
| `design-taste-frontend` | Websites and landing pages ("taste-skill") | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | 2.6.0 compact release | MIT |
| `emil-design-eng` | Animation, press states and interaction polish | [emilkowalski/skills](https://github.com/emilkowalski/skills) | `82d613b` | MIT |
| `ui-ux-pro-max` | Searching UX rules, palettes, fonts and React Native guidance | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | `ff766af` | MIT |
| `awesome-design-skills` | Trying one of 67 named styles | [bergside/awesome-design-skills](https://github.com/bergside/awesome-design-skills) | `f631a09` | MIT |

## What differs from the originals

- **impeccable**: its automatic hooks are not installed. The first time a session uses the skill, its launcher downloads a program from the project's GitHub releases and checks it against `scripts/engine-checksums.txt`. Telemetry is off in `.impeccable/config.json`.
- **design-taste-frontend**: the official compact release, which has no hook. The full kit is 122 MB.
- **ui-ux-pro-max**: its tests and maintainer-only validation files are left out.
- **awesome-design-skills**: the original is 67 separate skills. Here they are one skill with a picker (`SKILL.md`, written for this repo); each original `SKILL.md` is `styles/<name>/STYLE.md`, unchanged.
