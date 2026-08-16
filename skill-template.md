# Skill Template Reference

## Directory Structure

```
skills/
  {skill-name}/           # kebab-case directory name
    SKILL.md              # Required: skill definition
    .gitignore            # Optional: skill-specific ignores
    scripts/              # Optional: executable scripts
    references/           # Optional: cached data or reference docs
    evals/                # Optional: test cases
```

## Naming Conventions

- **Skill directory**: `kebab-case` (e.g., `fmhy-lookup`, `my-new-skill`)
- **SKILL.md**: Always uppercase, always this exact filename
- **Scripts**: `kebab-case.sh`
- **Evals**: `evals/evals.json`

## SKILL.md Format

opencode 只解析 `name` / `description`（必填）+ `license` / `compatibility` / `metadata`（可选），其余字段一律忽略。

```markdown
---
name: {skill-name}
description: Use when ... (opencode 要求的第三人称 + 触发关键词 + 使用场景)
license: MIT              # Optional
compatibility: opencode   # Optional
---

# {Skill Title}

{Brief description of what the skill does.}

## How It Works

{Numbered list explaining the skill's workflow}

## Usage

{Show common usage patterns}

## Output Format

{Show example output format}
```

## Best Practices

- **Keep SKILL.md under 500 lines** — put detailed reference material in separate files
- **Write specific descriptions** — helps the agent know exactly when to activate the skill
- **Use progressive disclosure** — reference supporting files that get read only when needed
- **Cache external data in references/** — if the skill fetches data from the web, cache it locally

## Description Guidelines

opencode 的 `description` 是技能能否触发的关键，缺省会被过滤：

- **第三人称**：以 "Use when..." 开头，不要写 "I help with..."
- **前置触发关键词**：把用户最可能说的词/文件名放在最前
- **限定范围**：仅在某类话题触发的技能用 "Use ONLY when..."，避免相邻话题误触发
- **一个技能一个职责**：写清楚做什么 + 什么时候用

## Git Ignore

- Root `.gitignore`: common ignores (`node_modules/`, `*.pyc`, etc.)
- Each skill can have its own `.gitignore`: for skill-specific cache/workspace

## Development Patterns

- External data/cache stored in `references/` (excluded via skill's .gitignore)
- File/path resolution must use Glob tool
