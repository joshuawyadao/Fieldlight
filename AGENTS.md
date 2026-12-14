# Fieldlight development

- Keep `main` clean. Start each addition on its own short-lived `feature/<topic>` branch from the latest `origin/main`. Reuse the current branch when it already belongs to the task. Preserve unrelated local changes.
- Run `make check preview` before pushing. For watch changes, use `make ready` when the SDK and private key are available. Say which targets were actually verified.
- Push the topic branch and use a pull request into `main`. Never bypass protection or push directly to `main`. Leave the merge to the maintainer.
- Keep signing keys, Garmin downloads, local configuration, personal locations and generated binaries out of commits.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow. Keep watch navigation usable without touch and check both round displays.
