# 0003. Give every saved entry a unique ID and update time, and version the data

- Status: Accepted
- Date: 2026-12-22

## Context

Today an entry is identified by its content: a noun by article and word (`der:tisch`), a verb by its infinitive. That works for the bundled, read-only vocabulary, but not for data the learner creates and edits:

- If the learner corrects a word (`die Lebensmittel` → `das Lebensmittel`), its key changes, and its progress and tags lose their link to it.
- After the beta (ADR 0001), data may be merged from several devices or a backend. Merging needs a stable identity and a way to tell which copy is newer.
- Exports made today must still import after the data format changes, for example when a field is added.

## Options considered

1. **Keep content-based keys only.**
   - Pros: nothing to add.
   - Cons: edits break links to progress; no safe merging across devices; no way to detect old formats.
2. **A unique ID and an update time on every user entry, and a version number on saved data and exports.**
   - Pros: an entry keeps its identity through edits; devices can merge without duplicates, with the newest change winning by update time; old exports can be migrated step by step.
   - Cons: a few extra fields; migrations need writing when the format changes.

## Decision

Every entry the learner creates or changes (words, progress records, tags) gets:

- `id`: a random UUID (`crypto.randomUUID()`), created once and never changed.
- `updatedAt`: an ISO 8601 timestamp, set on every change.

Saved data and every export file carry a `version` number. On load or import, older versions are migrated step by step to the current one before use.

Content-based keys stay for the bundled read-only vocabulary and for spotting duplicates when the learner adds a word that already exists.

## Consequences

- Positive: edits keep progress and tags attached; a future backend or second device can merge data by `id` and `updatedAt`; old exports stay importable.
- Negative: slightly larger data; each format change needs a migration and a test for it.
- Known limit: "newest `updatedAt` wins" can lose an edit if the same entry is changed on two devices before they sync, and device clocks can be wrong. That is acceptable for a single-user beta; revisit when sync is built (for example with per-field merging or server-assigned timestamps), in a new ADR.
- Follow-ups: add `id`, `updatedAt` and `version` in the storage foundation, with tests for migration and for importing an older export.
