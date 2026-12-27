# 0004. Use localStorage for the beta's browser storage

- Status: Accepted
- Date: 2026-12-23

## Context

ADR 0002 puts all saving and loading behind one storage module with an asynchronous interface, and leaves open which browser storage the first implementation uses. It now has to be decided, because the storage foundation is being built.

What the beta needs to store: the words a learner adds (about 1 KB each as JSON), later their progress and tags. A very active tester might add a few hundred words during the beta, so a few hundred kilobytes in total.

## Options considered

1. **localStorage**: a simple key-value store of strings, available in every browser.
   - Pros: tiny API, no library needed; works in the test environment (jsdom) as it is; easy to inspect in the browser's developer tools.
   - Cons: about 5 MB per site; synchronous, so a large write blocks the page; strings only, so the whole data set is serialised on every save.
2. **IndexedDB**: the browser's built-in database.
   - Pros: far larger quota; asynchronous; stores structured objects and can update single records.
   - Cons: verbose API, usually wrapped in a library (`idb`, Dexie); needs an extra package (`fake-indexeddb`) to run in tests; more code to maintain during the beta.

## Decision

The beta uses localStorage (option 1), through a small driver behind the storage module: the whole data set is stored as one JSON document under the key `wortschatz:user-data`.

At beta size, the data uses well under 10% of the quota, and writing it takes a fraction of a millisecond, so localStorage's limits do not matter yet. Because callers only see the asynchronous interface from ADR 0002, replacing the driver later changes no feature code.

## Consequences

- Positive: the least code that does the job; tests run against the real driver; no new dependencies.
- Negative: every save rewrites the whole data set; the 5 MB limit caps the data size.
- Follow-ups: the store asks for persistent storage after the first save, so the browser keeps the data under storage pressure (ADR 0001).
- Revisit, with a new ADR, when any of these happens: the data passes about 1 MB (roughly 1,000 words with progress), saves become noticeably slow, or the app needs to store larger items such as audio or images. The likely next step is an IndexedDB driver, or the backend from ADR 0001.
