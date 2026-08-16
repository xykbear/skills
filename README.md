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
