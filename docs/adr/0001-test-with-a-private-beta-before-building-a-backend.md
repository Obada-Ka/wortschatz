# 0001. Test with a private beta before building a backend

- Status: Accepted
- Date: 2026-12-22

## Context

Wortschatz is moving from a read-only vocabulary reference to a personal learning record: learners add their own words, learn them and practise them later. Version 1 will be tried by the owner and 5–10 friends in a private beta, planned for 15 March 2027.

The beta has to answer one question: do people keep adding and practising their own words? Later features (accounts, sync across devices, friends suggesting words to each other) all depend on the answer.

Constraints:

- One developer, working part-time (about 8–10 hours a week).
- Testers live in Germany, so storing their data on a server brings GDPR duties: a privacy policy, deletion on request, and a choice of where the data is stored.
- The app is hosted as a static site on Netlify and has no server today.

## Options considered

1. **Build the backend first** (Supabase: accounts, database, security rules, sync).
   - Pros: sync across devices from day one, no data lost when a browser is cleared, usage data on the server.
   - Cons: roughly 6–8 weeks of extra work, which moves the beta from March to May; GDPR work before we know the idea works; a server to maintain, which may need to change if the beta changes the idea.
2. **Private beta without a backend**: each tester's data stays in their own browser.
   - Pros: the beta starts on time; no personal data on a server; nothing to operate.
   - Cons: data can be lost if a tester clears their browser; words stay on one device; no automatic view of how testers use the app.

## Decision

We run the private beta without a backend (option 2), and build version 1 so that a backend can be added later without a rewrite (see ADRs 0002 and 0003). The beta's question does not need a server, and skipping the server keeps the beta on schedule.

The three risks of option 2 are covered in version 1:

| Risk                               | Mitigation                                                                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A tester loses their words         | Request persistent browser storage (`navigator.storage.persist()`), an Export / Import backup, regular reminders to export |
| Words are stuck on one device      | The export file moves them to another device                                                                               |
| No view of how testers use the app | An in-app feedback form (Netlify Forms, no backend needed) and a short check-in with each tester every two weeks           |

## Consequences

- Positive: the beta can start on 15 March 2027; no GDPR obligations for server-stored data during the beta; no infrastructure to run.
- Negative: testers must back up by hand; no multi-device use; feedback depends on testers speaking up.
- Follow-ups: implement the storage module, persistent storage and Export / Import before the beta.
- Revisit at the go/no-go review on 26 April 2027. Start the backend if testers kept using the app for 4 weeks **and** they ask for several devices or lose data, **or** if version 2 (friends sharing words) goes ahead, since that needs accounts either way. Record that decision in a new ADR.
