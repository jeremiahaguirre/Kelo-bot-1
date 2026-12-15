---
name: kelo-handoff
description: Write a Kelo-1 handoff and stop. Use when context passes about 250k tokens, when the coordinator asks for a handoff, or at a natural stopping point before a fresh machine takes over.
---
# Kelo-1 handoff (GEMINI.md 4.5)

1. Commit and push everything (`git status` clean; proof branches pushed too).
2. Write `.claude/handoffs/<branch with / as ->.md`, at most 40 lines:
   - Line 1: `Follow GEMINI.md section 3 Blender rules and 4.5 owners.`
   - Branch, head commit, what main was merged at.
   - Done: one line each, with commits and the measured numbers.
   - Next: numbered, in order, each with the exact command or file:line to start from.
   - Waits on: live proofs that must wait for another owner's model/footprint/branch.
   - Open findings: unverified items said plainly.
   - Commands: how to rerun the key checks.
3. Commit (as jeremiahaguirre <46036250+jeremiahaguirre@users.noreply.github.com>, no AI attribution lines), push.
4. Report to the coordinator in one line: `handoff ready <commit> (<branch>, <file>)`. Then stop: no new work.
