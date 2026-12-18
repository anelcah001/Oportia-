# Oportia source recovery gap report — 18 December 2026

## Scope and safety
Read-only comparison of the current Floot source inventory against the GitHub backup `anelcah001/Oportia-` on its default branch. No production files, database rows, or deployment settings were changed by this inventory.

- Floot project: `309dfd5d-2987-46f7-90a5-357c02fd3939`
- Production URL: https://oportia.floot.app
- Existing Supabase project: `cnmnhqeewmxyjcncmriu` (West EU / Ireland); preserve it.
- Floot inventory paths parsed: 245
- GitHub backup files now present: 146 (verified as blob files from the current Git tree)
- Remaining paths absent from GitHub: 100 by raw count (includes seeded UI examples and non-runtime/editor metadata; not all are required for a standalone deployment)
- Recovered before this continuation: 14 files (shared providers, theme/toast utilities, responsive hooks, push client and page layouts)
- Recovered during this continuation: 68 additional source/test files, chiefly reusable UI components and their styles, plus helper specifications.
- Important: the old baseline list below records the original gap and is historical; use the current counts above rather than treating every listed file as a production blocker.
- Standalone build blocker: this repository still has no `package.json`, dependency lockfile, or CI workflow. No independent build/deploy has been performed.
- Additional independent-work progress: added `docs/INDEPENDENT_BUILD_BLUEPRINT.md` with the recovered page map, API contracts, configuration contract and release gates; added `docs/SECURITY_REVIEW_2026-12-18.md` with source-level safeguards, DNS rebinding/RLS risks and security acceptance tests; linked both from the README.
- Floot action cap: the account reached its 100 daily build-action limit during this recovery; tool reported reset at 2026-12-19 08:00 UTC. This pauses further Floot reads/checks until reset; GitHub backup work remains available.

## Original baseline missing-file list (historical; not a current gap list)
- `components/Accordion.example.module.css`
- `components/Accordion.example.tsx`
- `components/Accordion.module.css`
- `components/Accordion.tsx`
- `components/Avatar.example.module.css`
- `components/Avatar.example.tsx`
- `components/Avatar.module.css`
- `components/Avatar.tsx`
- `components/Badge.example.module.css`
- `components/Badge.example.tsx`
- `components/Button.example.module.css`
- `components/Button.example.tsx`
- `components/Calendar.example.module.css`
- `components/Calendar.example.tsx`
- `components/Calendar.module.css`
- `components/Calendar.tsx`
- `components/Chart.example.module.css`
- `components/Chart.example.tsx`
- `components/Chart.module.css`
- `components/Chart.tsx`
- `components/Checkbox.example.module.css`
- `components/Checkbox.example.tsx`
- `components/Checkbox.module.css`
- `components/Checkbox.tsx`
- `components/Collapsible.example.module.css`
- `components/Collapsible.example.tsx`
- `components/Collapsible.module.css`
- `components/Collapsible.tsx`
- `components/Command.example.module.css`
- `components/Command.example.tsx`
- `components/Command.module.css`
- `components/Command.tsx`
- `components/ContextMenu.example.module.css`
- `components/ContextMenu.example.tsx`
- `components/ContextMenu.module.css`
- `components/ContextMenu.tsx`
- `components/Dialog.example.module.css`
- `components/Dialog.example.tsx`
- `components/Dialog.module.css`
- `components/Dialog.tsx`
- `components/DropdownMenu.example.module.css`
- `components/DropdownMenu.example.tsx`
- `components/DropdownMenu.module.css`
- `components/DropdownMenu.tsx`
- `components/FileDropzone.example.module.css`
- `components/FileDropzone.example.tsx`
- `components/FileDropzone.module.css`
- `components/FileDropzone.tsx`
- `components/Form.example.module.css`
- `components/Form.example.tsx`
- `components/Form.module.css`
- `components/Form.tsx`
- `components/HoverCard.example.module.css`
- `components/HoverCard.example.tsx`
- `components/HoverCard.module.css`
- `components/HoverCard.tsx`
- `components/Input.example.module.css`
- `components/Input.example.tsx`
- `components/Pagination.example.module.css`
- `components/Pagination.example.tsx`
- `components/Pagination.module.css`
- `components/Pagination.tsx`
- `components/Popover.example.module.css`
- `components/Popover.example.tsx`
- `components/Popover.module.css`
- `components/Popover.tsx`
- `components/Progress.example.module.css`
- `components/Progress.example.tsx`
- `components/Progress.module.css`
- `components/Progress.tsx`
- `components/RadioGroup.example.module.css`
- `components/RadioGroup.example.tsx`
- `components/RadioGroup.module.css`
- `components/RadioGroup.tsx`
- `components/Resizable.example.module.css`
- `components/Resizable.example.tsx`
- `components/Resizable.module.css`
- `components/Resizable.tsx`
- `components/ScrollToHashElement.module.css`
- `components/ScrollToHashElement.tsx`
- `components/Select.example.module.css`
- `components/Select.example.tsx`
- `components/Separator.example.module.css`
- `components/Separator.example.tsx`
- `components/Separator.module.css`
- `components/Separator.tsx`
- `components/Sheet.example.module.css`
- `components/Sheet.example.tsx`
- `components/Sheet.module.css`
- `components/Sheet.tsx`
- `components/Skeleton.example.module.css`
- `components/Skeleton.example.tsx`
- `components/Skeleton.module.css`
- `components/Skeleton.tsx`
- `components/Slider.example.module.css`
- `components/Slider.example.tsx`
- `components/Slider.module.css`
- `components/Slider.tsx`
- `components/Spinner.example.module.css`
- `components/Spinner.example.tsx`
- `components/Spinner.module.css`
- `components/Spinner.tsx`
- `components/Switch.example.module.css`
- `components/Switch.example.tsx`
- `components/Switch.module.css`
- `components/Switch.tsx`
- `components/Tabs.example.module.css`
- `components/Tabs.example.tsx`
- `components/Tabs.module.css`
- `components/Tabs.tsx`
- `components/Textarea.example.module.css`
- `components/Textarea.example.tsx`
- `components/Textarea.module.css`
- `components/Textarea.tsx`
- `components/ThemeModeSwitch.module.css`
- `components/ThemeModeSwitch.tsx`
- `components/Toaster.example.module.css`
- `components/Toaster.example.tsx`
- `components/Toaster.module.css`
- `components/Toaster.tsx`
- `components/Toggle.example.module.css`
- `components/Toggle.example.tsx`
- `components/Toggle.module.css`
- `components/Toggle.tsx`
- `components/ToggleGroup.example.module.css`
- `components/ToggleGroup.example.tsx`
- `components/ToggleGroup.module.css`
- `components/ToggleGroup.tsx`
- `components/Tooltip.example.module.css`
- `components/Tooltip.example.tsx`
- `components/Tooltip.module.css`
- `components/Tooltip.tsx`
- `helpers/deadline.spec.tsx`
- `helpers/formatDate.spec.tsx`
- `helpers/matching.spec.tsx`
- `helpers/readLimitedText.spec.tsx`
- `helpers/reliefweb.spec.tsx`
- `helpers/safeUrl.spec.tsx`
- `helpers/themeMode.spec.tsx`
- `helpers/urlIdentity.spec.tsx`
- `helpers/useDebounce.spec.tsx`
- `helpers/useMediaQuery.spec.tsx`
- `helpers/xmlEntities.spec.tsx`
- `pages/admin.guides.module.css`
- `pages/admin.news.module.css`
- `pages/admin.reports.module.css`
- `pages/auth.callback.module.css`
- `pages/forgot-password.pageLayout.tsx`
- `pages/how-it-works.pageLayout.tsx`
- `pages/privacy.module.css`
- `pages/privacy.pageLayout.tsx`
- `pages/profile.module.css`
- `pages/profile.pageLayout.tsx`
- `pages/reset-password.pageLayout.tsx`
- `pages/saved.module.css`
- `pages/saved.pageLayout.tsx`
- `pages/sign-in.module.css`
- `pages/sign-in.pageLayout.tsx`
- `pages/sign-up.module.css`
- `pages/sign-up.pageLayout.tsx`
- `pages/terms.module.css`
- `pages/terms.pageLayout.tsx`
- `static/__dev/dependencies.json`
- `static/__dev/design-principles.md`
- `static/__dev/native/android-manifest.xml`
- `static/__dev/native/ios-info.plist`
- `static/__dev/notes/mobile-build.md`
- `static/__dev/scheduled-jobs.json`
- `static/__dev/system-prompt.md`
- `static/__dev/todos.md`
- `static/manifest.json`
- `static/robots.txt`
- `static/sitemap.xml`

## Backup-only files
- None.

## Interpretation
The inventory includes example/demo files, page-layout wrappers, styles, developer metadata and static assets as well as runtime source. Some example files may not be required for a production build; the package manifest, lockfile and framework/build configuration still need exact recovery from the original project. Do not infer dependency versions.

## Next execution
1. Recover missing runtime components, route styles/layouts, helpers, static assets and project configuration in small verified batches.
2. Re-run this comparison after each batch until all required production files are represented.
3. Run clean install, typecheck, tests and production build only after the full manifest/configuration/source is recovered.
4. Keep Floot production and the existing Supabase project unchanged until independent deployment passes all release gates.

## Explicit release safeguard
Do not deploy this partial backup or switch production traffic. Imported opportunities remain pending/unverified; never auto-publish.
