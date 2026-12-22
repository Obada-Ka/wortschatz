# 0002. Keep all saving and loading behind one storage module

- Status: Accepted
- Date: 2026-12-22

## Context

Today the app only reads bundled vocabulary (`src/data/vocab.seed.json`) and keeps nothing between visits. Version 1 adds user data that must survive a reload: words the learner adds, their learning progress and review dates, tags, and settings.

ADR 0001 decided that this data lives in the browser during the beta, and may move to a backend (Supabase) later. If every feature talks to browser storage directly, moving to a backend means changing every one of those features.

## Options considered

1. **Each feature reads and writes browser storage directly** (for example `localStorage.setItem` in the add-word form).
   - Pros: least code today.
   - Cons: storage details spread across the app; moving to IndexedDB or a backend touches every feature; hard to test without a real browser.
2. **One storage module with a small interface** that every feature uses (for example `loadEntries`, `saveEntry`, `deleteEntry`, `exportAll`, `importAll`), with the browser implementation behind it.
   - Pros: switching the storage (localStorage → IndexedDB → Supabase) changes one module; features can be tested against an in-memory implementation; export and import live in one place.
   - Cons: a little more structure up front; the interface has to be designed with care so it fits a remote backend too (asynchronous calls, errors).

## Decision

All saving and loading of user data goes through one storage module (option 2). Features and stores never call `localStorage`, IndexedDB or a backend directly.

The interface is asynchronous from the start (every call returns a `Promise`), even though browser storage could be synchronous, so a network-backed implementation can replace it without changing callers. Whether the browser implementation uses `localStorage` or IndexedDB is decided when the module is built; the interface does not depend on it.

## Consequences

- Positive: moving to a backend after the beta means writing one new implementation of the module; features and tests stay the same. Tests use an in-memory implementation.
- Negative: one extra layer to maintain; the interface needs a version bump if it ever has to change.
- Follow-ups: build the module as the first step of version 1 (the storage foundation), with an in-memory implementation for tests and Export / Import on top of it.
- Enforcement: the project's lint rules for folder boundaries can forbid direct use of browser storage outside the module.
