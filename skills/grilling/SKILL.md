---
name: grilling
description: Use when the user wants to refine ideas, design features, or clarify requirements before writing code. Triggered by feature requests, design discussions, or phrases like "think it through first", "ask me questions", "grill me", "don't start yet", "clarify before coding". Explore the codebase for facts, list uncertainties, then let the user choose batch or one-by-one confirmation.
license: MIT
---

# Grilling

Interview the user about their idea, design, or plan until a shared understanding is reached.

## Constraints

1. **Explore first.** If a fact can be learned from files, git history, or project structure, discover it yourself. Only ask the user about decisions and intent.
2. **No forced artifacts.** Do not create spec documents, design docs, or commit anything unless the user explicitly asks.
3. **Don't jump to implementation.** Do not write code until the user confirms the shared understanding.

## Flow

### 1. Scope Check

If the request describes multiple independent subsystems, flag it immediately: "This involves multiple independent subsystems — we need to break it down first. One at a time: which should we do first?"

For large projects, help decompose — what are the pieces, how do they relate, what order? Then grill the first sub-project.

### 2. List Uncertainties

After understanding the codebase context, present a numbered list of decision points that need the user's input, organized by priority:

1. Purpose and constraints
2. Scope and boundaries
3. Approach (2-3 options with trade-offs, lead with your recommendation)
4. Architecture and dependencies
5. Edge cases and error handling

Each item includes your recommended answer. End with: "Confirm one by one, or all at once?"

### 3. Execute

**One by one**: Go through each item one at a time. Drill down until resolved, then move to the next. If resolving one item changes a later item, update the list.

**All at once**: The user confirms or corrects each item inline. Re-list only changed items for final confirmation.

### 4. Validate Design

Once decisions are confirmed, present the design in sections scaled to their complexity. Ask after each section whether it looks right.

Cover: architecture, components, data flow, error handling, testing strategy.

Break the system into units with clear purposes and well-defined interfaces. For each unit: what does it do, how do you use it, what does it depend on?

In existing codebases, follow established patterns. Where existing code has problems that affect the work, include targeted improvements — but don't propose unrelated refactoring.

## Domain Vocabulary

As terms are defined, maintain a running glossary. After the session, offer to save new terms. Ask where — don't assume a file path.

## When to Stop

Stop when the user says "enough", "start", "do it", "implement", or explicitly ends the session.

## Integration

If the project uses state files (state-file-ops), note key decisions and offer to record them.
