# Android / Google Play release readiness

Last checked: 27 December 2026  
Production web app: https://oportia-1zg.pages.dev/  
Latest preview deployment: https://independent-runtime.oportia-1zg.pages.dev/

## Completed

- Production web manifest is present and uses standalone display mode.
- The web app has an install/offline service worker.
- 192×192 and 512×512 PNG launcher icons are generated from checked-in base64 sources by `scripts/prepare-pwa-icons.mjs` during every `npm run build`.
- The manifest declares PNG icons for Android/PWA use and retains the SVG fallback.
- GitHub Actions workflow `.github/workflows/android-pwa-validation.yml` validates the manifest, actual PNG signatures/dimensions (including the separate maskable icon), service-worker install/fetch handlers, manifest link, and production HTTPS endpoint.
- Android PWA asset readiness workflow run #12 succeeded on 27 December 2026.
- Main independent build run #483 succeeded on 27 December 2026.
- Cloudflare preview deployment run #241 succeeded on 27 December 2026. Its smoke tests passed for the home, sign-in, sign-up, news, how-it-works, admin, saved, and applications routes; anonymous discovery/enrichment API requests correctly returned 401 with no-store headers; and two published/verified opportunity detail records were confirmed through the public data API.

## Not yet completed

- The latest preview is deployed, but production promotion has not been confirmed.
- No Trusted Web Activity (TWA) Android project has been generated.
- No signed Android App Bundle (AAB) or release APK has been built or device-tested.
- No final Android package/application ID has been selected.
- No upload keystore has been created and secured.
- No `/.well-known/assetlinks.json` has been published with a confirmed package ID and signing-certificate SHA-256 fingerprint.
- Google Play Console registration, store listing, content declarations, and release track have not been completed.
- Privacy and Terms pages remain operator-review drafts.

## Why Bubblewrap validation is not part of the passing CI check

The previous Bubblewrap validation job successfully prepared Node.js, JDK 17 and Android SDK, and passed manifest/service-worker reachability checks. The Bubblewrap quality-validation command then failed because the Google PageSpeed Insights API returned HTTP 429 (rate limited). The CI workflow now validates the PWA assets directly and no longer depends on that external rate-limited API. This is a narrower check; it is **not** a successful Bubblewrap/TWA validation and must not be described as one.

## Google Play requirements to plan for

- Google Play Console developer registration has a one-time US$25 fee.
- For personal developer accounts created after 13 November 2023, Google requires a closed test with at least 12 testers continuously opted in for at least 14 days before applying for production access.
- These requirements are separate from preparing a working AAB and do not guarantee approval or revenue.

Official references:
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/9859348
- https://github.com/GoogleChromeLabs/bubblewrap

## Release gate

Do not upload or publish an Android release until the TWA package ID, signing key custody, Digital Asset Links file, legal pages, and actual Android device testing are complete. Keep the PWA available on the web while these Android-specific items are prepared.
