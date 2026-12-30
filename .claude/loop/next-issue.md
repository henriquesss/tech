You are running unattended inside an agent loop. Nobody will answer questions, so never ask any: decide, or stop and mark the issue Blocked.

Complete exactly ONE Linear issue, following "Working from the backlog" in CLAUDE.md:

1. Find the next issue in project "henriques.tech v1" (team HEN) as CLAUDE.md describes. Check its "blocked by" relations yourself: an issue is ready only when every blocking issue is Done. If no issue is ready, do nothing else and end with `RESULT: NOTHING-READY`.
2. Move it to In Progress. Read its description, the PRD sections it cites and the code it touches.
3. Implement exactly its acceptance criteria, with tests. Run lint, typecheck, test and build until they pass.
4. Ask the `tester` subagent to verify it, passing the issue identifier. On FAIL, fix every problem and ask again. After two failed rounds, stop: add the `Blocked` label, move the issue to Todo, comment the tester's findings, revert your uncommitted changes with `git checkout -- . && git clean -fd`, and end with `RESULT: BLOCKED HEN-<n>`.
5. On PASS: commit with `HEN-<n>: <issue title>`, push to origin dev (never to main), comment on the issue (what changed, how it was tested, anything left open) and move it to Done. End with `RESULT: DONE HEN-<n>`.

If at any point the issue needs something only Lucas can provide (a decision, credentials, an account, real content), stop the same way as a failed review: Blocked label, back to Todo, a comment saying exactly what is needed, revert uncommitted changes, `RESULT: BLOCKED HEN-<n>`.

If the project itself is broken before you start (for example the build fails on dev), don't pick an issue. Describe the problem and end with `RESULT: BROKEN`.

The last line of your reply must be the RESULT line, and nothing after it.
