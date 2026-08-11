---
slug: clerky-design-system
status: draft
order: 2
role_on_site: anchor
client: Clerky
industry_tag: Legal tech
title: Design handoff breaks the moment the recipient is an AI, not a person
capabilities:
  - Design system architecture
  - AI-ready documentation
  - Figma to code handoff
evidence_type: TODO
evidence_text: TODO — pilot defect metric to be added
evidence_attribution: TODO
engagement_dates: March 2026 to now
my_role: Design Systems Engineer
public: true
naming_cleared: true
external_link: https://clerky.com
---

# Clerky

Anchor project. Second card in site order.

## Card

Fixed slots, same as every other card. Do not add slots here.

| Slot | Value |
|---|---|
| 1. Hero shot | TODO — filename to be added |
| 2. Industry tag | Legal tech |
| 3. Client name | Clerky |
| 4. Title | Design handoff breaks the moment the recipient is an AI, not a person |
| 5. Capability tags | Design system architecture, AI-ready documentation, Figma to code handoff |
| 6. Evidence | TODO — pilot defect metric or quote to be added |

Notes for build:
- Slot 6 is an evidence slot, not a metric slot. A number and an attributed quote are both valid, but nothing confirmed exists yet. Do not publish this card live until slot 6 is filled with a real value.
- Industry tag is Legal tech, not Legal AI. Two words max.
- Title carries no client name and no jargon.

## Page

Total copy is 223 words. Cap is 350. Do not expand it during build.

### Problem hook

An engineering team moving to AI coding agents can't rely on a human catching what the agent misreads. Every gap between a Figma file and shipped code becomes a correction pass, and correction passes don't scale.

### Hero shot

TODO — filename to be added

### What I did

Design Systems Engineer. March 2026 to now.

Architected a three-tier token system (primitives, semantic, component) covering color, border radius, spacing, and responsiveness, mapped to the existing Figma color scale.

Built the component library in Figma, binding each component to the semantic token layer as it was created.

Wrote AI-context documentation for every component and token so coding agents parse structure and intent instead of inferring it.

Defined a fixed text size scale for the team's Tailwind CSS v4 implementation, replacing the full default Tailwind type scale.

Authored the defect classification system (T1/T2/T3) and the zero-T1 pass gate that the pilot is measured against.

### Proof blocks

Each block is one image plus one caption line. Cap is four. Images are pending, marked TODO below. Do not publish a block live until its image exists — an image-less block is not shippable per the "never keep a caption without its image" rule.

**Block 1. Did he solve something hard.**
Image: TODO
Caption: A component was inferring a CSS slot it should have declared. Caught in review, the fix went into the architecture, not a patch on top of it.

**Block 2. Did he ship it.**
Image: TODO
Caption: The token and component model shipped through a real build pipeline and held up at pilot scale on the Documents App.

**Block 3. Does he have credibility here.**
Image: TODO
Caption: Set the defect classification system, T1 blocking, T2 architectural, T3 minor, with zero T1 defects as the hard gate for the whole system.

### Outcome

Validated the AI-ready token and component model at pilot scale on the Documents App.

### Next project

Link to qbench, the next card in site order.

## Image requirements

| File | What it shows | Redaction |
|---|---|---|
| TODO (hero) | To be defined | Remove all client-identifying data, real filing content, and any third-party company names |
| TODO (proof 1, CSS slot bug) | To be defined | Remove real client data and any third-party company names |
| TODO (proof 2, pilot / Documents App) | To be defined | Remove real client data, real document content, and any third-party company names |
| TODO (proof 3, defect classification) | To be defined | Remove real client data and any third-party company names |

Hard rules on imagery, same as every other project on the site:
- No third-party firm names anywhere. Not in a screenshot, not in a caption, not in alt text.
- No named colleague identities.
- No real filing or document content.

## Claims and their basis

For anyone editing this page later. Every line traces to something real.

| Claim | Basis |
|---|---|
| Design Systems Engineer, March 2026 to now | Engagement scope, confirmed directly. |
| Three-tier token system (primitives, semantic, component) covering color, border radius, spacing, responsiveness | `token-conventions.md`, which defines the three layers and the naming convention. |
| Component library built and bound to semantic tokens in Figma | Job description tasks and deliverables; `token-conventions.md`. |
| AI-context documentation written for components and tokens | Job description deliverable ("structure components with specific naming, hierarchy, and metadata to ensure legibility for AI agents"). |
| Fixed text size scale defined for Tailwind CSS v4, replacing the default scale | Stated directly as part of the workflow. |
| Defect classification system (T1/T2/T3) and zero-T1 pass gate | `0001-one-shot-pass-line.md` (ADR 0001), accepted 2026-06-10. |
| CSS slot bug caught in review, fixed architecturally | Stated directly as the strongest narrative anchor for this project. |
| Validated at pilot scale on the Documents App | Stated directly as the current, accurate framing (explicitly not "delivered a platform-wide AI-ready system"). |

## Do not claim

- No revenue attribution.
- No lead-generation attribution.
- No claim of platform-wide rollout. The confirmed framing is pilot-scale validation on the Documents App only; the remaining ~20 applications have not been addressed.
- No specific defect counts or percentages until the real pilot numbers are supplied.
- No invented numbers anywhere on the page.

## Clearance status

- Naming Clerky: cleared (public, naming_cleared true).
- Colleague names (design reviewer, engineering contacts, CEO): not cleared, stay unnamed.
- Contract vehicle (Toptal): not cleared, stay unnamed.
- Third-party firm names: not cleared, do not use.
- Pilot/customer identity: not applicable — this is an internal engineering deliverable, no external pilot customer is implicated. Default to not cleared regardless.

## Outstanding TODOs before this can go live

- [ ] Evidence slot (frontmatter + card slot 6): real quote or pilot defect metric.
- [ ] Hero shot filename.
- [ ] Three proof block images and final filenames.
- [ ] Flip `status` from `draft` once the above are filled.
