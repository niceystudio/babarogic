# Portfolio content review

The September 2026 revision uses existing project MDX, `resources/work` source notes, and presentation content. The approved narrative expansion supersedes the older 350-word limits. New metrics and research activities have not been invented.

## Remaining factual questions

- Hoot: confirm exact engagement dates. Both decks now use “Concept through launch” instead of conflicting durations. The project year reflects the existing 2025 start reference.
- Omnisafe: provide one specific design change that employee testing caused. The public case describes prototype validation, not a production rollout.
- QBench: existing descriptions lack dated claim references. The revision does not add adoption, speed, or error-reduction claims. Confirm the migration pilot status and workflow MVP delivery evidence before adding stronger outcomes.
- FLYR: both formats retain the 2024 delivery outcomes and now include attributed product marketing from [FLYR’s Groups page](https://www.flyrhospitality.com/groups), reviewed September 15, 2026. The reported conversion and speed claims are not individual design impact. The older interaction and adoption figures remain excluded.
- Fintelli: the earlier 60% retention figure has no defined cohort or time window and is no longer promoted.
- Résumé: supply a file or public URL to replace the email request with a download.

## Contact configuration

Set `PUBLIC_INQUIRY_ENDPOINT` to the HTTPS form endpoint in the build environment to enable the existing multi-step form. This is a public endpoint, never a secret API key. Rebuild after setting it. The endpoint must accept the existing JSON payload and support browser CORS requests.

Without an endpoint, “Start a project” immediately offers email and booking. It does not collect answers that cannot be sent. Live delivery must be tested once an endpoint is supplied.

## Featured work

Set `featured: true` in a project's frontmatter to include it in the homepage selection, ordered by `order`. The current set is Finiti, Clerky, and Hoot. Every card opens its public page; `deck` adds an optional presentation link on that page.
