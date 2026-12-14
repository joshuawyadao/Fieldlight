# Contributing to Fieldlight

Use one change per branch. Keep the app useful outdoors with one hand on the camera.

## Start a feature

From a clean checkout, update your remote references and start a branch from the current main branch. Replace `short-topic` with a description of the change.

```sh
git fetch origin
git switch --no-track -c feature/short-topic origin/main
make check preview
```

If you do not have write access, fork the repository and use the same branch naming in your fork. Start from the latest upstream main.

## Check the change

- Use Node.js 20 or later and GNU Make for offline tests and the browser preview. No account or private key is required.
- For screen changes, check 260 px and 280 px round displays. Include the buttons pressed and expected result in the pull request.
- For native changes, follow the [first-test guide](docs/First-Test.md) when possible. Distinguish offline results, Garmin simulator results and hardware observations.
- Use fictional or public example locations. Remove GPS traces and sensitive screenshots. Keep `local.mk`, keys, SDK files and build output local.

## Submit

Review your diff, commit only the intended files, then run `git push -u origin HEAD`. Open a pull request into `main` from your `feature/` branch. Include the reason for the change, how to reproduce it and what you tested.

The required **CI Verify** job checks the branch prefix, runs the offline tests and builds the preview. Update your branch if main has moved, and resolve review conversations before a squash merge. The maintainer handles the merge. Use a new branch for the next change.
