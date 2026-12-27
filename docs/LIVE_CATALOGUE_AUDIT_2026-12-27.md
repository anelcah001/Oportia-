# Live catalogue audit — 27 December 2026

## Scope and method

Read-only aggregate queries were run against the existing Oportia Supabase project on 27 December 2026. No opportunity rows, source records, or user records were changed. Selected opportunity pages were independently checked against official employer vacancy pages.

## Current catalogue snapshot

| Measure | Live result |
|---|---:|
| Opportunity records | 1,307 |
| Draft + pending verification | 909 |
| Expired + pending verification | 373 |
| Archived + rejected | 17 |
| Verified + published | 7 |
| Verified + expired | 1 |
| Records with past application deadlines | 391 |
| Records missing eligibility text | 1,252 |
| Records missing application requirements | 1,160 |
| Pending records with current/future deadline | 418 |
| Pending records with deadline, eligibility, requirements, source URL and application URL populated | 35 |
| Active source records | 18 |
| Active sources with feed/API URL configured | 8 |
| Active sources never checked | 10 |

The database has 1,307 records. Status dimensions must be read together: 909 are draft/pending; 373 are expired/pending; 17 are archived/rejected; 7 are verified/published; and 1 is verified/expired. Do not describe all 1,282 pending-verification rows as active drafts.

The 35 pending records with core fields populated are candidates for manual review, not automatically publishable. Field presence is not proof of correctness or current availability.

## Review of the seven already-published records

A live query confirmed all seven records are marked published, verified and publication_status=published. Each has one verification log with all four review flags true and an HTTPS evidence URL.

The seven are:
- WFP Consultant — Social and Behaviour Change Specialist, Nairobi; deadline 28 December 2026.
- IOM Head of Programmes (P), Bujumbura; deadline 31 December 2026.
- IOM Programme Officer (Migration, Environment, and Climate Change) (P), Antananarivo; deadline 31 December 2026.
- WFP Business Support Assistant (Human Resources), Dhaka; deadline 3 January 2027.
- WFP Programme Assistant (Vulnerability Analysis and Mapping), Cox's Bazar; deadline 3 January 2027.
- WFP Communication Assistant, Mogadishu; deadline 4 January 2027.
- WFP Monitoring Assistant, Dadaab; deadline 7 January 2027.

Official pages were reachable and current for these listings during the 27 December review. WFP pages confirmed current deadlines and nationality restrictions for its Dhaka and Mogadishu roles; the Dadaab and Nairobi vacancies also displayed current deadlines. IOM's Head of Programmes and Madagascar pages displayed the relevant titles, locations and 31 December deadlines.

**One data-quality flag:** the IOM Madagascar page is titled “Programme Officer (Migration, Environment, and Climate Change) (P)” but part of its retrieved narrative refers to a “Programme Manager.” The page itself is the official IOM vacancy page and its title/location/deadline match the Oportia record, but the narrative mismatch should be reviewed before treating the record as fully clean. Do not silently rewrite the employer's wording.

## Three priority pending candidates independently checked against official pages

These records are pending and were not approved or modified by this audit:

1. **IOM Information and Communications Technology (ICT) Officer (P)** — Yaounde, Cameroon; P-2; deadline 28 December 2026, 22:59 Geneva local time as displayed by IOM. Official page confirms the role, location, grade, deadline, degree/experience pathways and English/French language requirement. The official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24562

2. **IOM Supply Chain Associate (Global Stocks)** — Nairobi, Kenya; G-5; deadline 29 December 2026, 23:55 as displayed by IOM. Official page confirms the role, location, grade, deadline, fixed-term duration, internal/external application and supply-chain duties. The official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24452

3. **IOM Senior Programme Assistant Engineer (Shelter and Infrastructure)** — Nairobi, Kenya; consultancy; deadline 4 January 2027, 23:55 as displayed by IOM. Official page confirms the role, location, deadline, engineering degree and four years' humanitarian shelter/WASH/NFI experience, and English/Swahili requirements. The official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24647

These are promising candidates for a logged-in administrator to compare field-by-field and approve using Oportia's existing atomic review function. The database review function requires an authenticated admin identity and four explicit checks; this audit did not bypass that control or write directly to the opportunity table.

## Immediate operational priorities

1. Continue field-by-field official-source checks on the remaining 35 pending candidates with core fields populated.
2. Review expired pending records through a deliberate archive/expiry process; preserve audit history.
3. Resolve the Madagascar narrative discrepancy through a documented review.
4. Verify that the seven published records render correctly on the actual public production site.
5. Keep discovery and enrichment draft-only; never auto-publish.
6. Continue the member/admin authentication and RLS acceptance matrix before production cutover.


## Public-launch blockers confirmed in source

- The current Privacy page explicitly labels itself a publication draft. It says there is no in-app account-deletion feature yet and that the operator still needs to provide a verified privacy contact and an access/correction/deletion request process.
- The current Terms page explicitly labels itself a draft and still needs the operator's legal identity, jurisdiction, contact details, effective date and reviewed dispute process.
- These are genuine public-launch blockers. Do not remove the draft warnings or claim the legal pages are complete until the missing operator details and actual data-handling process are confirmed.

## Evidence boundary

All counts above came from read-only live database queries on 27 December 2026. Official vacancy-page checks used employer pages, not third-party reposts. No records were approved, rejected, archived, deleted or otherwise changed during this audit.
