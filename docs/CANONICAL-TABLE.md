| Canonical Table.Column        | Data Type | Slate Source Field (Fill in yours)                  | HubSpot / Salesforce Equivalent           |
| ----------------------------- | --------- | --------------------------------------------------- | ----------------------------------------- |
| prospects.external_id         | Text (PK) | `Slate Ref ID` / `GUID`                             | `hs_object_id` / `Lead.Id`                |
| prospects.cohort              | Text      | `Entry Term - Fall 2027`                            | `Close Quarter` / `Fiscal_Period`         |
| prospects.segment             | Text      | `Major` / `Student Type`                            | `Industry` / `Deal_Tier`                  |
| stage_transitions.stage_name  | Text      | `Inquiry`, `App Started`, `Submitted`, ` Deposited` | `MQL`, `SQL`, `Opportunity`, `Closed Won` |
| stage_transitions.occurred_at | Timestamp | `Inquiry Date` / `App Submitted Date`               | `hs_date_entered_sql` / `StageChangeDate` |
| touchpoints.channel           | Text      | `Slate Deliver Email` / `UTM Source`                | `utm_source` / `Campaign.Type`            |
| touchpoints.campaign_name     | Text      | `Deliver Mailing Name` / `UTM Campaign`             | `Campaign.Name`                           |
