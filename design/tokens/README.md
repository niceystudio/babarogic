# Tokens

Elyx token files: colors, lengths, numbers and strings, one file per type
(for example `colors.elyx`, `spacing.elyx`).

The site's source of truth is `src/styles/global.css` (light values in
`@theme` / `:root`, the night palette under `html[data-theme='dark']`) and
`design-system/tokens/tokens.json`. Mirror those names here, with the dark
values under `@context(appearance=dark)`.
