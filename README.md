[English](./README.md) | [中文](./README.zh-CN.md)

---

# xykbear-skills

Personal AI Agent Skills collection for AI coding assistants.

## Installation

```bash
npx skills add xykbear/skills
```

Or manually:

```bash
git clone https://github.com/xykbear/skills.git
cp -r skills/{skill-name} ~/.agents/skills/
```

## Available Skills

### fmhy-lookup

Search FMHY (Free Media Heck Yeah) wiki for free tools, software, and site recommendations.

**Use when:**
- Finding free tools, software, apps, sites, or resource recommendations
- Looking for video downloaders, VPNs, ad blockers, password managers, proxy tools, download utilities, etc.

**Examples:**
- "Find me a free video downloader"
- "What are some good password managers?"
- "Recommend some free proxy tools"

### grilling

Interview the user about their idea, design, or plan until a shared understanding is reached before writing code.

**Use when:**
- Refining ideas, designing features, or clarifying requirements before coding
- User wants to think things through first ("grill me", "don't start yet", "clarify before coding")
- Feature requests or design discussions need structured questioning

**Examples:**
- "Let's think this through before we start"
- "Ask me questions to clarify what I need"
- "Don't start coding yet, let's nail down the design"

### prompt-creator

Help users create, optimize, and document system prompts (AGENTS.md).

**Use when:**
- User wants to document/persist conversation experience into rules
- Asking about refining system prompts
- Wanting to optimize/review existing agents.md configuration

**Examples:**
- "Document this session's learnings into my agents.md"
- "Review my current AGENTS.md for improvements"
- "What can be extracted from this conversation?"

### brood

Subagent orchestration discipline for opencode. Splits settled requirements into bounded modules with named, ledgered subagents; separates author from verifier/runner roles; recovers after compaction from the ledger instead of guessing by task title.

**Use ONLY when:** the user explicitly names brood after requirements are settled. It deliberately does not auto-trigger on task shape.

**Examples:**
- "用 brood 派发这个重构"
- "Split this into modules and dispatch with brood"
- "压缩后找不回谁在干什么了，brood list 一下"

**Boundaries and limits:**
- **opencode only.** Built on the local server API (`POST /api/session`, `synthetic`, `context`), verified against opencode v2.4.2 whose API is marked experimental; `doctor` fails loudly when endpoints drift.
- **No `fork_turns: "all"` equivalent.** A child session cannot inherit the parent conversation, so context must be carried by a written four-section card or a token-capped `tail:N` injection. This is the main cost gap versus the upstream Codex version.
- **Execution stays in the main session by default.** Delegation pays only when all three hold: the card is much shorter than the task, acceptance is machine-checkable, and the main window is the real bottleneck. Otherwise the main session executes and an independent reviewer checks afterwards.
- **Explicit invocation only.** Auto-triggering on "looks multi-module" was evaluated and rejected as unreliable.

**Derived from:** [DevriesL/brood](https://github.com/DevriesL/brood) (MIT, commit `515e669b3482`), a Codex-oriented skill using `collaboration.spawn_agent` / `fork_turns`; this is a second distillation rewritten for opencode primitives.

### plan-review-ceo

CEO/founder-mode plan review. Challenge strategic foundations, find the 10x opportunity, rethink the problem statement, and expand scope when it creates a better product.

**Use when:**
- You need strategic perspective on a plan before execution
- Asking "is this ambitious enough", "think bigger", "expand scope"
- A plan feels like it could be a feature when it should be a product

**Examples:**
- "Is this plan ambitious enough?"
- "Review this plan from a strategy perspective"
- "What's the 10x version of this feature?"

### plan-review-design

Designer's eye plan review. Rates each design dimension 0-10, explains what would make it a 10, then helps improve the plan to get there.

**Use when:**
- You need UI/UX validation of a plan before implementation
- Asking for a "design critique" or "design plan review"
- A plan has UI/UX components that should be reviewed pre-build

**Examples:**
- "Review the design decisions in this plan"
- "Is this UI going to feel intentional or generic?"
- "Rate this plan's design completeness"

### plan-review-eng

Engineering manager-mode plan review. Lock in the execution plan — architecture, data flow, diagrams, edge cases, test coverage, performance.

**Use when:**
- You need technical validation of a plan before implementation
- Reviewing architecture, "engineering review", "lock in the plan"
- About to start coding and want to catch architecture issues first

**Examples:**
- "Review the architecture of this plan"
- "Engineering review before I start"
- "Is this implementation plan solid?"

> These three plan-review skills are derived from [garrytan/gstack](https://github.com/garrytan/gstack) (MIT), adapted for opencode.

## Usage

Skills are automatically available once installed. The agent will use them when relevant tasks are detected.

Simply describe your needs naturally - no special commands required.

## License

MIT License - See [LICENSE.txt](./LICENSE.txt)
