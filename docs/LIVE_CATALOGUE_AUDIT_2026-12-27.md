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

## Follow-up review — 27 December 2026

A fresh read-only query reconfirmed the catalogue counts above and found additional candidates with future deadlines and populated eligibility/requirements/source/application fields. A direct lookup of the latest verification log for the five records below returned no log row. They therefore remain unreviewed in Oportia's audit trail even where their official pages have been independently checked during this follow-up.

4. **IOM National Consultant- Field Operations and Infrastructure** — Bujumbura, Burundi; deadline 30 December 2026, 23:00 as displayed by IOM. The official page confirms the vacancy title, location, deadline and infrastructure responsibilities. Because it is explicitly a National Consultant position and the retrieved posting does not clearly state the nationality/work-permit rule, do not publish until the local-national eligibility condition is confirmed from IOM. Official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24758

5. **IOM National Consultant- MHPSS** — Bujumbura, Burundi; deadline 27 December 2026, 23:00 as displayed by IOM. The official page confirms the title, location and closing date. A third-party repost states that this is for Burundi nationals only, while the Oportia eligibility text itself says the official page did not explicitly state the nationality/work-permit rule. Treat it as an exclusion until IOM's national-consultant eligibility rule is confirmed; its deadline is also imminent. Official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24553

The ICT Officer role accepts both first- and second-tier candidates; the official page defines external candidates outside its listed non-represented member states as second tier. It requires English and French and a master's degree plus two years' relevant experience, or a university degree plus four years. This is a real opportunity but second-tier applicants are considered after eligible first-tier applicants. Official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24562

The Supply Chain Associate role accepts internal and external candidates and is based in Nairobi. The official page requires five years of supply-chain-related experience, with two years in logistics/warehousing/transport within the UN system or an international public organization desirable; English is required. Official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24452

The Senior Programme Assistant Engineer role is based in Nairobi and closes 4 January 2027. The official page confirms a civil/environmental engineering or architecture degree, four years implementing shelter/settlement/WASH/NFI programmes in humanitarian crises, and English and Swahili. Official page: https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/24647

**Important verification boundary:** manual checks outside the app do not set Oportia's verification flags. These candidates must go through the authenticated administrator review flow, with the four checks recorded, before publication. Do not update verification_status or status directly through SQL to work around the review controls.

## Immediate operational priorities

1. Complete authenticated admin review for the three strong candidates, starting with the Nairobi consultancy and Nairobi Supply Chain role while their deadlines remain open.
2. Confirm local-national restrictions before considering either Burundi National Consultant role.
3. Continue field-by-field official-source checks on the remaining 35 pending candidates with core fields populated.
4. Review expired pending records through a deliberate archive/expiry process; preserve audit history.
5. Resolve the Madagascar narrative discrepancy through a documented review.
6. Verify that the seven published records render correctly on the actual public production site.
7. Keep discovery and enrichment draft-only; never auto-publish.
8. Continue the member/admin authentication and RLS acceptance matrix before production cutover.

## Public-launch blockers confirmed in source

- The current Privacy page explicitly labels itself a publication draft. It says there is no in-app account-deletion feature yet and that the operator still needs to provide a verified privacy contact and an access/correction/deletion request process.
- The current Terms page explicitly labels itself a draft and still needs the operator's legal identity, jurisdiction, contact details, effective date and reviewed dispute process.
- These are genuine public-launch blockers. Do not remove the draft warnings or claim the legal pages are complete until the missing operator details and actual data-handling process are confirmed.

## Evidence boundary

All counts above came from read-only live database queries on 27 December 2026. Official vacancy-page checks used employer pages, not third-party reposts, except where explicitly noted for the Burundi MHPSS nationality caveat. No records were approved, rejected, archived, deleted or otherwise changed during this audit.


## Additional official-source triage — 27 December 2026

A further batch of pending UNDP/UNCDF records was checked against official vacancy pages using exact job identifiers. These checks are research notes only; they do not create Oportia verification logs or approve records.

Potentially suitable for continued public-listing review:
- **UNDP Project Assistant, Support to HIV and Building Resilient and Sustainable Systems for Health/Social Services Facilities** — Podgorica, Montenegro; NPSA-5; closing 29 December 2026 at 22:59 as displayed by UNDP. Official page says internal and external applicants may apply; requires English and Montenegrin, and secondary education plus five years' relevant experience or a bachelor's degree plus two years. Because it is a national PSA role, the review should confirm any country-nationality/residency rule before publication. Official page: https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38747
- **UNDP/UNCDF Programme Specialist — Financing for Environment** — home-based; IPSA-11; closing 30 December 2026 at 04:59 as displayed by UNDP. Official page says internal and external applicants may apply; requires a master's degree plus seven years' relevant experience or bachelor's plus nine years, and English. This is a highly experienced specialist role. Official page: https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/37081
- **UNDP Nature Investments Intern — Planet Hub** — home-based/Madrid, four positions; internship; closing 7 January 2027 at 04:59 as displayed by UNDP. Official page requires current graduate-school enrolment or a recent qualifying graduate within one year of graduation, English, CV and motivational letter. Internship is unpaid, although a stipend may be provided under UNDP policy; remote interns provide their own equipment, internet and workspace. Clearly label this as an internship and disclose the compensation conditions. Official page: https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38757
- **UNDP Programme Coordinator** — Tirana, Albania; NPSA-9; closing 7 January 2027 at 04:59 as displayed by UNDP. Official page says internal and external applicants may apply; English and Albanian are required. Because this is a national PSA role, confirm any country-nationality/residency rule before publication. Official page: https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38785

Do not treat the following as open to general external applicants:
- **UNDP MEAL Analyst**, Baghdad (job 38720): title explicitly limits applicants to Tier 0, 1 and 2; it is not open to general external applicants.
- **UNDP Project Analyst, Demography and Diaspora**, Podgorica (job 38781): title explicitly limits applicants to Tier 1 and 2.
- **UNDP Small Grants Programme Assistant**, Seychelles (job 38808): title explicitly limits applicants to Tier 1 and 2.
These can be kept out of public-facing recommendations for ordinary external applicants unless the intended audience is clearly eligible under UNDP's tier system. Official pages: https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38720 ; https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38781 ; https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38808

The **UNDP Programme Specialist (Planet)** record in Honiara (job 38027) is stale: its official page shows a closing date of 10 December 2026. It must not be published as open.

**Evidence boundary:** The official vacancy pages were readable through search results on 27 December 2026. These notes should be reconciled with the exact Oportia record and checked once more in the live employer portal before an administrator records the four verification flags. Do not directly modify database statuses from these notes.
