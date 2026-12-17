# CereX Change Approval Guard

Forge app for Jira Cloud, built for **Codegeist 2026**. It adds an issue panel that checks a supplier master-data change request for missing evidence **before** a person approves it, and returns a short risk report. It is read-only: it never approves, edits or sends anything.

- Demo video: https://youtu.be/Ka9nIMPryZ4
- Forge app ID: `6bc75079-c499-48fe-8288-7f593bea5a6c`
- Judge install and test steps: [`JUDGE_INSTALL_AND_TESTING_20261109.md`](JUDGE_INSTALL_AND_TESTING_20261109.md)
- License: MIT

## What it does
1. A reviewer opens a Jira issue and the **CereX Change Approval Guard** panel.
2. **Check this Jira change request** makes an authenticated Jira `GET /rest/api/3/issue/{key}` as the signed-in user (`read:jira-work` scope only).
3. The app reads these fields from the issue description: `BP_ID`, `CHANGE_TYPE`, `JUSTIFICATION`, `EVIDENCE_REF`, `BANK_CHANGE` (and `SECOND_REVIEWER` for bank changes).
4. The result is `READY_FOR_HUMAN_REVIEW` or `HOLD_FOR_REVIEW`, with explicit codes for what is missing or sensitive. `BANK_CHANGE: YES` always holds. A closed issue holds. If Jira cannot be read, the result is `UNVERIFIABLE_NO_JIRA`.

`READY_FOR_HUMAN_REVIEW` does **not** mean approved. The app checks that an evidence reference is present, not that the referenced document is authentic. The rules are deterministic and explainable; no LLM makes the decision.

## How this relates to CereX
"CereX" is the name of the project and its design approach (permission-gated, evidence-first review). **The Forge app does not call the CereX local agent.** The manifest also declares a Rovo agent and action that expose the same read-only assessment; that Rovo path has not been verified end-to-end, so no Rovo or agent bonus is claimed.

## Try it
The signed Forge installation link is not stored in this repository. It is given to judges in the Codegeist submission. Installing needs Jira site administrator rights.

Sample issue description (synthetic data only):

```text
BP_ID: SUPP900128
CHANGE_TYPE: UPDATE
JUSTIFICATION: Synthetic supplier contact correction documented for independent review
EVIDENCE_REF: DEMO-READY-20261109-01
BANK_CHANGE: NO
```

Keep the issue Open or In Progress. Expected: `READY_FOR_HUMAN_REVIEW`, `External changes: 0`. Negative test: remove `EVIDENCE_REF` or set `BANK_CHANGE: YES`. Expected: `HOLD_FOR_REVIEW`.

## Run the local tests
```sh
npm install
npm test                          # 33 tests
node scripts/judge-ablation.mjs   # six synthetic cases plus a "Jira unavailable" check
node scripts/manifest-audit.mjs   # manifest structure check
```
Output of the ablation run is in [`evidence/synthetic-sponsor-ablation.json`](evidence/synthetic-sponsor-ablation.json).

## What has and has not been verified
Verified by the author:
- Forge app registered, `forge lint` clean, deployed to development and production, installed on one dedicated Jira Cloud test tenant (app version 2).
- Live read-only panel on synthetic issues returned `READY_FOR_HUMAN_REVIEW` after a fix for Jira ADF `hardBreak` nodes, which had merged several fields into one line. A regression test covers it.

Not verified:
- Installation on a judge's own site (not observed).
- A real Rovo agent invocation.
- False-positive or false-negative rates on real change requests, supplier-fraud prevention, business value, or product security. The tests cover policy logic on synthetic fixtures only.

No employer data, passwords or API tokens are in this repository. Everything is original code plus synthetic fixtures.
