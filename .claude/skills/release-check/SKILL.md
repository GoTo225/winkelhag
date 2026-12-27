---
name: release-check
description: Test and publish a version of Winkelhag. Use when a change is finished and should reach the player, or before anything is pushed.
---

# Release a version

A version is **green** when `tools/test.mjs` passes, the pictures look right, and `tools/publish.mjs` reports `Ready`. Only green versions reach `main`: the player starts the game from the folder where `main` is checked out.

## Steps

1. **Commit everything** on a branch in its own worktree and merge `main` into it.
   Done when `git status` is empty.

2. **Test.**
   ```
   node tools/test.mjs --village
   ```
   `--village` also opens a copy of the player's own maps. For a quick look while working, name single tests: `node tools/test.mjs edit saves`.
   Done when it prints `Everything passed`. A failure is either a bug in the game or in the test: find out which by repeating that one test, then fix the cause and run everything again.

3. **Cover what is new.** The tests read menus and buildings from the game, so new buildings and texts are included already. New behavior (a new gesture, dialog or kind of save) needs its own check in `TESTS` in `tools/test.mjs`. Describe what the player gets, through the same clicks the player makes.
   Done when removing the new behavior would turn a check red.

4. **Look at the pictures** in the folder the test prints: `own-map`, `village-*`, `surroundings`, `tools-*`, `layout-*`, `english*`.
   Done when you have opened each of these and compared anything suspicious with the version before.

5. **Measure, if the change runs in every frame or while building:** use the `find-stutter` skill.

6. **Publish.**
   ```
   node tools/publish.mjs --push
   ```
   It checks authorship and personal data, moves `main` forward, updates the player's folder and pushes. It stops with a reason if something is not in order; fix that reason in the commits themselves.
   Done when it prints `Published`.

7. **Tell the player** in their language what is new, what is still weak, and that F5 or a restart loads it.

Report test results as they are, including checks that could not run.
