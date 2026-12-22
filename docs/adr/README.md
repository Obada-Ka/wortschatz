# Architecture decision records

Short records of the decisions that shape Wortschatz: what we decided, why, and what it costs. They let anyone (including future us) understand why the code looks the way it does, without digging through chat history.

## Decisions

| #                                                                    | Decision                                                                 | Status   | Date       |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------- | ---------- |
| [0001](0001-test-with-a-private-beta-before-building-a-backend.md)   | Test with a private beta before building a backend                       | Accepted | 2026-12-22 |
| [0002](0002-keep-all-persistence-behind-one-storage-module.md)       | Keep all saving and loading behind one storage module                    | Accepted | 2026-12-22 |
| [0003](0003-give-every-entry-a-unique-id-update-time-and-version.md) | Give every saved entry a unique ID and update time, and version the data | Accepted | 2026-12-22 |
| [0004](0004-use-localstorage-for-the-beta-storage.md)                | Use localStorage for the beta's browser storage                          | Accepted | 2026-12-23 |

## When to write one

Write an ADR when a decision is hard to reverse, affects more than one part of the app, or when someone will later ask "why did we do it this way?". Examples: choosing a storage technology, adding a backend, changing the data format, splitting the app into micro-frontends.

Small, easily reversed choices (a colour, a component name) do not need one.

## How to write one

1. Copy the template below into `NNNN-short-title-in-kebab-case.md`, using the next free number.
2. Keep it to about one page. Write the context and the options before the decision.
3. Add it to the table above and open a pull request, so the decision gets reviewed like code.
4. Never rewrite an accepted ADR. If a decision changes, write a new ADR and mark the old one **Superseded by NNNN**.

Statuses: **Proposed** (under discussion), **Accepted**, **Deprecated** (no longer relevant), **Superseded by NNNN**.

## Template

```markdown
# NNNN. Title stating the decision

- Status: Proposed
- Date: YYYY-MM-DD

## Context

What is the situation, and what problem forces a decision? Include the constraints.

## Options considered

1. **Option A**: what it is, pros, cons.
2. **Option B**: what it is, pros, cons.

## Decision

What we chose, in one or two sentences, and the main reason.

## Consequences

- Positive: what gets easier.
- Negative: what gets harder or what we give up.
- Follow-ups: work this creates, and when to revisit the decision.
```
