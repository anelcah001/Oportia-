# Oportia opportunity matching rules

Oportia's personalised discovery is a relevance aid, not an eligibility decision or a promise that an applicant will be accepted.

## Inputs

Matching uses only profile fields the member chooses to provide: nationality, education level, field of study, experience level, preferred opportunity types, preferred countries, interests, and remote-only preference.

## Eligibility handling

- The matcher never excludes an applicant from a shortlist based on nationality. It is a relevance signal, not an eligibility engine.
- An explicit nationality match adds relevance points; an explicit mismatch produces a caution asking the member to confirm eligibility with the provider.
- Missing eligible-country data is unknown; it is never treated as proof of ineligibility.
- Global terms such as `Worldwide`, `Global`, and `All nationalities` add a limited relevance signal, while still prompting members to confirm any additional restrictions.
- Common aliases are normalised for the Democratic Republic of the Congo, Republic of the Congo, United States, and United Kingdom.
- Country preferences are compared as complete country values, including comma/semicolon/pipe/slash-separated location components. Arbitrary substring matches are not accepted.

## Relevance scoring

The current heuristic adds points for an explicit eligible-nationality match (+5), a global eligibility signal (+3), preferred opportunity type (+2), preferred country (+2), relevant interests or field of study (+2), education wording (+1), experience wording (+1), and remote availability when remote-only is selected (+1).

Labels are descriptive thresholds: Strong match (5+), Possible match (2–4), and Check eligibility (below 2). A low score or country mismatch never hides an opportunity; the member can still inspect the official eligibility rules.

## Safety and product boundaries

- Match points are not probabilities.
- A high score never overrides official eligibility rules or provider-specific restrictions.
- Text matching can miss synonyms and may match wording without understanding context.
- Members must check the provider's official eligibility rules, deadlines, and application instructions before applying.
- Only opportunities already verified and published by Oportia are eligible for public discovery; the matching helper does not publish or modify listings.

## Regression coverage

`tests/opportunity-matching.test.mjs` covers nationality aliases, missing and mismatched eligibility data, global eligibility, preferred-country matching, interests, remote preference, and empty-profile fallback. It transpiles the matching helper in memory and runs in the independent CI build.