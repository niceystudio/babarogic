---
slug: omnisafe
status: blocked
order: 3
client: Omnisafe
industry_tag: Insurance
title: Staff who had used terminals for years needed new software
capabilities:
  - 0 to 1 product design
  - Design system
  - Enterprise UX
evidence_type: scope
evidence_text: 16 modules, testable end to end before a line of code
engagement_dates: March 2023 to October 2023
my_role: Lead product designer and department lead
public: true
naming_cleared: true
---

# Omnisafe

Insurance operations platform, greenfield. Dusseldorf.

## Card

| Slot | Value |
|---|---|
| 1. Hero shot | `hero.jpg` |
| 2. Industry tag | Insurance |
| 3. Client name | Omnisafe |
| 4. Title | Staff who had used terminals for years needed new software |
| 5. Capability tags | 0 to 1 product design, Design system, Enterprise UX |
| 6. Evidence | 16 modules, testable end to end before a line of code |

## Page

261 words. Cap is 350.

### Problem hook

Policies, claims, appointments and client records lived in separate terminal systems people had used for years. Sixteen modules had to be designed at once, and nobody would know if the system worked until it was built.

### Hero shot

`hero.jpg`

### What I did

Lead product designer and department lead for three designers. March to October 2023.

Mapped all 16 modules and how work moves between them before designing a screen.

Built the system as published libraries: primitive and semantic tokens, then components consuming those tokens, then screen libraries consuming those components.

Wired the prototype to those libraries, so a change to a token or a component updates every screen in it.

Ran the whole system past the employees who would use it daily, while it was still editable.

Externalised all interface copy to translation keys so translations inject at runtime without touching layout.

### Proof blocks

**Block 1. Did he solve something hard.**
Image: `proof-01-flow-map.jpg`
Caption: One flow map for 16 modules, drawn before any interface existed.

**Block 2. Does he have credibility here.**
Image: `proof-02-tokens.jpg`
Caption: Primitive and semantic token layers across light and dark, each marked ready for dev.

**Block 3. Did he ship it.**
Image: `proof-03-living-prototype.mp4`
Caption: The prototype consumes the same published libraries as the design files. A token change updates every screen in it, so the whole system stayed testable while it was still cheap to change.

**Block 4. Did it move something.**
Image: `proof-04-testing.jpg`
Caption: BLOCKED. Needs one thing user testing caught that never reached engineering.

### Outcome

The full system was tested with real employees before engineering started.

### Next project

## Build blockers

1. **Shipped or prototype.** The case study library says the CRM was conceptualized. The Contra page says the final tool improved efficiency at Omnisafe. These are different claims and only one can go on the site. Do not publish the outcome line until this is settled.
2. **Proof block 4 has no content.** If no testing example exists, cut to three blocks. Do not write a caption without evidence behind it.
3. **Proof block 3 needs a screen recording, not a still.** A static shot of a prototype is indistinguishable from a static shot of a mockup, which makes the strongest claim on the page unprovable. If no recording exists, record one from the Figma file or cut the block.

## Image requirements

| File | What it shows | Redaction |
|---|---|---|
| `hero.jpg` | CRM dashboard | Blur insurer names |
| `proof-01-flow-map.jpg` | Full 16 module flow map | None needed |
| `proof-02-tokens.jpg` | Token sheet, light and dark | None needed |
| `proof-03-living-prototype.mp4` | Component or token change propagating through screens | None needed |
| `proof-04-testing.jpg` | Depends on the blocker above | Blur employee names |

Hard rule: Allianz, AXA, ERGO and any other insurer name appearing in task tables or list views must be removed or blurred in every image.

## Claims and their basis

| Claim | Basis |
|---|---|
| Lead product designer, department lead for three designers | LinkedIn and the Contra case study |
| March to October 2023 | LinkedIn export, authoritative on dates |
| 16 modules | Contra case study and the case study library |
| Layered published libraries and wired prototype | Goran, direct account of the work |
| Tested with real employees before engineering | Contra case study states prototype validation with real users |
| Translation keys externalised for runtime injection | Case study library, Phrase pipeline |

## Do not claim

- No "100 percent design system utilization". The denominator is undefined and it is not an outcome.
- No "3 designers in the design department" as an outcome. That is team size.
- No efficiency or productivity improvement figures. None are measured.
- Do not repeat the token architecture depth used on the Finiti or legal platform pages. On this page the design system exists to prove the product was testable before build, not to prove system depth. Depth belongs in the interview deck.
