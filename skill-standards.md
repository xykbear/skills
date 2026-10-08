# Skill Development Standards

## Overview

This document defines the standards for skill development in this repository.

## Reference

For template format, see: [skill-template.md](./skill-template.md)

---

## Why This Matters

### SKILL.md Reference Loading

> ⚠️ **Runtime 差异（重要）**：下面的 `@` **greedy** 行为属 **Claude Code 等 runtime**，**OpenCode V2 不适用**——OpenCode 只把 SKILL.md 正文 + 支持文件路径样本加入上下文，**引用内容一律由 agent 按需 Read**（V2 Skills 文档：`Supporting file contents are not loaded automatically. The agent reads them when the skill directs it to do so.`）；OpenCode 里 `@` 仅用于**输入框**提及技能（`@skill-id`）。

- **`@refs/api.md`（Claude Code 等）** → **greedy**：技能触发即加载全部引用，易致上下文膨胀。
- **`[text](path)` 或 plain path（各 runtime 通用，推荐）** → **lazy**：由模型按 workflow 阶段决定何时读；OpenCode 下引用只会 lazy。

### Layer/Grade Impact on Structure

| Layer | Structure | References |
|-------|-----------|------------|
| Atomic | Single file | None needed |
| Composite | Entry + references/ | By class |
| Workflow | Multi-layer | Per phase |

---

## Classification, Layering & Grading

### Layer (分层) - By Complexity

| Layer | Definition | Use Case |
|-------|------------|----------|
| Atomic | Single operation | File reading, formatting, simple transforms |
| Composite | Multiple atomic operations | MCP server, tool sets |
| Workflow | Multi-step with branching | Complex business logic |

### Class (分类) - By Function Type

| Class | Description |
|-------|-------------|
| `data-extraction` | Data extraction, parsing |
| `file-transform` | File format conversion |
| `code-generation` | Code generation, refactoring |
| `analysis` | Analysis, review, evaluation |
| `workflow` | Workflow orchestration |

### Grade (分级) - By Complexity Level

| Grade | Criteria |
|-------|----------|
| Grade 1 | Single function, minimal config, no variants |
| Grade 2 | 2-3 variants/frameworks, moderate complexity |
| Grade 3 | Multiple variants, edge cases, high complexity |

---

## File Reference Standards

### In SKILL.md

> OpenCode V2 下**无 greedy**：三种写法对 OpenCode 都只是文本/路径样本，引用由 agent 按需 Read。下表 "Greedy" 仅属 Claude Code 等 runtime。

| Format | Loading Mode | Description |
|--------|--------------|-------------|
| `@file.md` | Greedy（**仅 Claude Code 等**；OpenCode 无触发） | 技能触发即加载全部引用 |
| `[text](path)` | Lazy (Recommended) | 模型按 workflow 阶段决定 |
| `plain-path` | No trigger | 仅文本引用 |

### Recommended Pattern

**✅ Embedded Lazy Loading**
```markdown
## Phase 1: Research
When you need best practices: [📋 Best Practices](../refs/best-practices.md)

## Phase 2: Implementation
When you need code examples: [⚡ TypeScript Guide](../refs/typescript.md)
```

**❌ 不推荐：顶层声明（仅在支持 `@refs` greedy 的 runtime，如 Claude Code）**
```markdown
## References
- @refs/api.md    # 该 runtime 下会随技能触发全部加载
- @refs/ts.md
```
> OpenCode V2 下 `@refs` 无触发，此写法等价于普通文本路径——仍推荐统一用 `[text](path)`（lazy）。

---

## Directory Structure

### By Layer

```
# Atomic/Grade 1 - Simple Structure
skill-name/
├── SKILL.md              # Direct inclusion
└── (no references/)

# Composite/Grade 2 - Standard Structure
skill-name/
├── SKILL.md              # Entry + workflow
└── references/           # Grouped by class

# Workflow/Grade 3 - Layered Structure
skill-name/
├── SKILL.md              # Top-level coordination
├── layer-1/
│   ├── SKILL.md
│   └── references/
├── layer-2/
│   ├── SKILL.md
│   └── references/
└── shared/               # Shared resources
```

### Standard Structure

```
skill-name/
├── SKILL.md              # Entry point + workflow
├── scripts/              # Executable scripts
└── references/           # Reference documents
```

---

## Frontmatter

### opencode 支持（运行时生效）

opencode 的 skill loader 只解析以下字段，其余一律忽略：

```yaml
---
name: my-skill
description: Use when ... Use ONLY when ... (前置触发关键词)
license: MIT
compatibility: opencode, claude-code
metadata:
  source: ...
---
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `name` | ✅ | kebab-case，与目录名完全一致，≤64 字符，全局唯一 |
| `description` | ✅ | 缺省会被过滤，模型永远看不到该技能。第三人称（"Use when..."），前置触发关键词，需要限定范围用 "Use ONLY when..." |
| `license` | 可选 | 开源许可声明 |
| `compatibility` | 可选 | 兼容的 runtime 列表 |
| `metadata` | 可选 | 字符串到字符串的 map，opencode 透传不解析 |

### 扩展字段（opencode 忽略，仅供内部参考）

以下字段来自本 repo 的 layer/class/grade 分类体系，**opencode 不解析、不影响行为**。它们仅作为开发与维护时的元数据，可写可不写：

```yaml
layer: atomic|composite|workflow
class: data-extraction|file-transform|...
grade: 1|2|3
```

> ⚠️ 若技能同时发布到 Claude Code / Cursor 等 runtime，这些字段在彼处可能被保留或用于排序；但对 opencode 无任何功能影响，切勿依赖它们触发行为。

---

## Best Practices

1. **Keep SKILL.md under 500 lines** - Detailed content in references/
2. **Write specific descriptions** - Ensures correct skill triggering
3. **Use progressive disclosure** - Reference files loaded only when needed
4. **Cache external data in references/** - Local cache for web data

---

## Development Workflow

When creating or modifying skills:

1. Define the opencode-parsed frontmatter first (`name` + `description`)
2. Optionally classify with layer/class/grade as maintenance metadata
3. Follow the appropriate directory structure
4. Use embedded references in workflow sections
4. Test with realistic prompts
