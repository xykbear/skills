# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## Repository Overview

A collection of skills for AI coding agents (OpenCode, Claude, Cursor, etc.). Skills are packaged instructions that extend agent capabilities.

## Publishing to skills.sh

### Installation

```bash
npx skills add xykbear/skills
```

Or manually:

```bash
git clone https://github.com/xykbear/skills.git
# Copy specific skill to agent's skills directory
cp -r skills/{skill-name} ~/.agents/skills/
```

### Publishing Checklist

Before releasing a new skill:

1. **Update README.md** - Add new skill to "Available Skills" section
2. **Update README.zh-CN.md** - Add Chinese translation
3. Test skill locally
4. Commit and push

### Skill Template

Read [skill-template.md](./skill-template.md) when:
- Creating a new skill
- Modifying existing skill structure
- Having questions about the standards

### Skill Standards

For classification, layering, grading and reference standards: [skill-standards.md](./skill-standards.md)

### Derived Skills — Upstream Baseline Alignment

The `plan-review-*` skills are **二次蒸馏** from [garrytan/gstack](https://github.com/garrytan/gstack)
(MIT), adapted for opencode. Each distilled SKILL.md records the upstream version
it was distilled from in frontmatter `metadata.gstack-version`.

**When to check for upstream drift (trigger, then fetch upstream `VERSION` and compare):**
- User mentions gstack, plan review, or asks to update/sync the plan-review skills
- Working on agent-skills and touching these skills

**Check procedure (when triggered):**
1. Compare upstream `VERSION` with the `gstack-version` recorded in each skill's frontmatter
2. If different, fetch the upstream source skill (`plan-*-review`) and evaluate what changed
3. The upstream SKILL.md is heavy with gstack infrastructure (preamble/telemetry/
   gbrain/plan-mode). **Only port genuine methodology**: review sections, cognitive
   patterns, protocols, question formats. Never port the infra.
4. After merging, bump `metadata.gstack-version` to the new upstream version.

**Do NOT** build automation (scripts/hooks) for this — it's a manual review workflow
triggered by the user or this prompt.

**brood** is a second distillation of [DevriesL/brood](https://github.com/DevriesL/brood) (MIT),
a skill written for OpenAI Codex (`collaboration.spawn_agent` / `fork_turns`). The pinned
upstream commit lives in `metadata.upstream-commit`; when touching the skill, compare it with
the repo's latest commit and only port methodology — opencode has no `fork_turns: "all"`
equivalent, so behavior around context inheritance is intentionally divergent, not stale.

### License

MIT License - See LICENSE.txt

### Git Ignore

- Root `.gitignore`: common ignores (`node_modules/`, `*.pyc`, etc.)
- Each skill can have its own `.gitignore`: for skill-specific cache/workspace
