# Oportia Android / Google Play release preparation

## Chosen packaging route

Use a Trusted Web Activity (TWA) generated with Bubblewrap. The app will present the live Oportia PWA in a browser-backed full-screen Android experience. Keep the website as the single source of truth; do not create a separate Android-only catalogue or authentication system.

Production web origin: https://oportia-1zg.pages.dev/
Web manifest: https://oportia-1zg.pages.dev/manifest.json
Package ID proposal: com.oportia.app (must be checked for availability and permanently confirmed before first Play upload).

## Work already present in the web app

- Vite + React application and mobile-first web UI.
- Web manifest at public/manifest.json.
- Service worker at public/service-worker.js, registered from src/main.tsx in production.
- Oportia SVG app icon at public/icon.svg.
- HTTPS hosting on Cloudflare Pages.

## Required before generating the final Android bundle

1. Confirm the production origin is the intended permanent app origin. Changing it later requires TWA and Digital Asset Links updates.
2. Validate the deployed manifest and service worker over HTTPS on the production host.
3. Complete end-to-end tests for sign-up, sign-in, password reset, saved opportunities, applications, and admin separation.
4. Publish a real privacy policy and complete Play Console Data safety declarations based on actual data flows. The current legal pages must not be treated as final while they identify themselves as drafts.
5. Create the TWA project with Bubblewrap using the deployed manifest and a permanent Android package ID.
6. Generate and safely back up the upload signing key. Never commit the keystore or passwords to Git.
7. Upload the first signed Android App Bundle (.aab) to Play Console internal testing.
8. After Play Console App Signing is configured, obtain the app-signing SHA-256 certificate fingerprint and publish /.well-known/assetlinks.json on the exact production origin. Do not invent a fingerprint or publish a placeholder association.
9. Verify that the installed app opens as a verified Trusted Web Activity, not a browser Custom Tab fallback.
10. Complete store listing, content rating, target audience, ads declaration, app access instructions, Data safety, privacy policy, and closed testing requirements before production release.

## Google Play account and testing gates

- Google Play Console developer registration has a one-time US$25 fee and identity verification.
- New personal developer accounts created after 13 November 2023 must complete a closed test with at least 12 testers continuously opted in for 14 days before applying for production access.
- These steps require the account owner's participation and cannot be bypassed by a build workflow.

## Security and release rules

- Never expose Supabase service-role credentials in Android or browser code.
- Never commit keystores, passwords, Play service-account JSON, or signing secrets.
- Do not submit while privacy, data handling, authentication, or opportunity verification flows are materially incomplete.
- A successful build is not a Play Store publication. Only call the app published after Google approves the production release and a public Play listing URL exists.

## References

- Trusted Web Activity: https://developer.chrome.com/docs/android/trusted-web-activity
- Bubblewrap quick start: https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- Digital Asset Links: https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs
- Play Console registration: https://support.google.com/googleplay/android-developer/answer/6112435
- Closed testing requirements: https://support.google.com/googleplay/android-developer/answer/14151465
