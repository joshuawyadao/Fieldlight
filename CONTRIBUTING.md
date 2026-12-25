# Contributing to Fieldlight

Use one change per branch. Keep the app useful outdoors with one hand on the camera.

Start with [current capabilities and limits](docs/Status.md), then see the [architecture and display design](docs/Architecture.md), [decisions](docs/Decisions.md) and [agent guide](AGENTS.md).

## Start a feature

From a clean checkout, update your remote references and start a branch from the current main branch. Replace `short-topic` with a description of the change.

```sh
git fetch origin
git switch --no-track -c feature/short-topic origin/main
make verify
```

If you do not have write access, fork the repository and use the same branch naming in your fork. Start from the latest upstream main.

## Check the change

- Use GNU Make and a current Node.js 24 release to match CI. On Node 26, run `nvm install 26` and confirm `node -v` shows at least 26.15.1. Both `make check` and `make preview` reject earlier 26.x releases. If Make still selects an older binary, check the `NODE` override in `local.mk` or pass `NODE="$(command -v node)"`. No account or private key is required.
- For screen changes, check 260 px and 280 px round displays. Include the buttons pressed and expected result in the pull request.
- For native changes, follow the [first-test guide](docs/First-Test.md) when possible. Distinguish offline results, Garmin simulator results and hardware observations.
- Use fictional or public example locations. Remove GPS traces and sensitive screenshots. Keep `local.mk`, keys, SDK files and build output local.

## Offline verification

Run `make verify` from the Git checkout. It runs `make check preview`, checks the generated app and guide markers, then runs the benchmarks, preview tests and guide tests together before checking local links. The shorter `make check preview` and `make benchmark` work in a source export.

For a preview change, run `node --test tests/preview.test.mjs` and check the [scenarios](README.md#try-it) on both sizes. The automated tests use a simulated clock and drawing surface. Check actual text fit and pointer and keyboard input in a browser. For a benchmark failure, compare the affected scenario with the [recorded measurements](docs/Status.md#preview-and-benchmarks) before adjusting a limit.

The checker reads working copies of tracked Markdown files. Stage new guides and screenshots by name before running it. It checks inline relative links, simple heading fragments and HTML screenshot paths. For headings that start with `#`, include inline code in the fragment. For example, `## Run make verify` links to `#run-make-verify` even when the command is formatted as code. Repeated headings use the next free suffix such as `-1` or `-2` on that page.

The checker skips inline code examples and fenced blocks. Review accuracy, external URLs and more complex Markdown by hand.

## Submit

Review your diff, commit only the intended files, then run `git push -u origin HEAD`. Open a pull request into `main` from your `feature/` branch. Include the reason for the change, how to reproduce it and what you tested.

The required **CI Verify** job checks the PR branch prefix and runs `make verify`. Add regression coverage for changed behavior. Update affected guides, status and decisions in this PR or explain why they still apply. If main moves, update the branch and repeat the affected checks. Request independent review of the latest revision, recheck fixes and resolve conversations before a squash merge. The maintainer handles the merge. Use a new branch for the next change.
