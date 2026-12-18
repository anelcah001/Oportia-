# Oportia opportunity matching rules

Oportia's personalised discovery is a relevance aid, not an eligibility decision or a promise that an applicant will be accepted.

## Inputs

Matching uses only profile fields the member chooses to provide: nationality, education level, field of study, experience level, preferred opportunity types, preferred countries, interests, and remote-only preference.

## Eligibility handling

- A nationality is excluded only when the opportunity has an explicit, non-empty eligible-country list and the member's nationality does not match any listed country or an explicit global-eligibility term.
- Missing eligible-country data is unknown; it is never treated as proof of ineligibility.
- Global terms such as `Worldwide`, `Global`, and `All nationalities` prevent a country-mismatch exclusion, but members are still told to confirm additional restrictions with the official provider.
- Common aliases are normalised for the Democratic Republic of the Congo, Republic of the Congo, United States, and United Kingdom.
- Country preferences are compared as complete country values, including comma/semicolon/pipe/slash-separated location components. Arbitrary substring matches are not accepted.

## Relevance scoring

The current heuristic adds points for an explicit eligible-nationality match (+5), a global eligibility signal (+3), preferred opportunity type (+2), preferred country (+2), relevant interests or field of study (+2), education wording (+1), experience wording (+1), and remote availability when remote-only is selected (+1).

Labels are descriptive thresholds: Strong match (5+), Possible match (2–4), and Check eligibility (below 2). An explicit nationality exclusion returns Check eligibility and marks the result excluded from the personalised shortlist.

## Safety and product boundaries

- Match points are not probabilities.
- A high score does not override an explicit eligibility exclusion.
- Text matching can miss synonyms and may match wording without understanding context.
- Members must check the provider's official eligibility rules, deadlines, and application instructions before applying.
- Only opportunities already verified and published by Oportia are eligible for public discovery; the matching helper does not publish or modify listings.

## Regression coverage

`helpers/matching.spec.tsx` covers nationality inclusion/exclusion, missing eligibility data, global eligibility, country aliases, prefix collisions, short-code substring false positives, and matching a country embedded in a combined location.

The tests are committed but must be run in the recovered original build/test environment before release.