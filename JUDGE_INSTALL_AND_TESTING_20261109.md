# CereX Change Approval Guard — Judge Installation & Verification

**App:** `CereX Change Approval Guard`, Forge App ID `6bc75079-c499-48fe-8288-7f593bea5a6c`.
**Track:** Apps for Specialized Industries (manufacturing / supplier master-data change governance).

## Installation

Use the developer's **official signed Forge installation link** under the app's Developer Console > Distribution (Sharing, Jira selected). A signed link was generated on November 9 and HTTP 200 verified. The link can be provided in Devpost Additional Info; it must not be replaced with an invented URL or a link to the console itself. Installing user must have Jira site administrator rights.

The app requests **read:jira-work** scope only. It uses Forge's native Jira issue panel, with an authenticated user-context read of the current issue. Production and development versions were installed on the owner's dedicated test tenant a dedicated Jira Cloud test tenant as app version 2.

## Synthetic issue to reproduce

Create a Jira issue with *description* containing the following lines (line breaks may be ADF hardBreak nodes):

```
BP_ID: SUPP900128
CHANGE_TYPE: UPDATE
JUSTIFICATION: Synthetic supplier contact correction documented for independent review
EVIDENCE_REF: DEMO-READY-20261109-01
BANK_CHANGE: NO
```

Keep Jira issue status Open or In Progress. In the **CereX Change Approval Guard** panel, click `Check this Jira change request`. Expected: `READY_FOR_HUMAN_REVIEW`, evidence fields populated, `External changes: 0`, and no automatic approval. This **does not verify the underlying documents**.

For a negative test, remove `EVIDENCE_REF` or change `BANK_CHANGE: YES`. Expected: `HOLD_FOR_REVIEW` with an explicit risk. The app does not modify Jira, SAP, or any bank account. A closed Jira issue also produces a hold.

## Evidence and limitations

- Forge CLI authenticated as owner; production deployment successful. Development installation performed and Jira synthetic issue `CLSD-6` visibly returned `READY_FOR_HUMAN_REVIEW` after ADF hardBreak parser fix.
- 33/33 local test cases passed, including missing evidence, bank-change, closed issue, unauthorized data transport, and line-break regression.
- Installed production version v2 in test tenant; **judge's separate-site installation has not been observed**, so installation is not asserted independently verified for arbitrary tenants.
- The manifest declares a Rovo agent/action, but **no real Rovo agent invocation has been verified**. Do not enter Rovo bonus without verified runtime demo.
- Demo video: https://youtu.be/Ka9nIMPryZ4. The Devpost entry was submitted on 9 November 2026 and its story was edited later to clarify that the Forge app does not call the CereX local agent.

Source code: this repository.
