# AGENTS.md

All agents follow [`CLAUDE.md`](CLAUDE.md) in this repository. It is a scoped copy of the master rules and they win if anything here disagrees.

- Work only inside the story packet you were given (`tasks/`). One story, one branch.
- Use only tables and functions in the data dictionary. Missing = stop and report.
- Never edit `contracts/`, `docs/reference/`, `.github/`, `CLAUDE.md` or `AGENTS.md` without an explicit task to do so.
- Never weaken a test, a policy or a CI rule to make something pass. Three repair attempts maximum, then stop and report.
- Never use real data or secrets. Never approve or merge a pull request.
