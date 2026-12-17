# Your design system is now an agent’s brief

At Clerky, a component inferred a CSS slot it should have declared. Review caught it. I fixed the architecture so the structure was explicit the next time an agent used it.

That small bug explains a bigger problem with moving design and engineering to an agentic workflow. Decisions that people can work around become assumptions an agent has to make.

A designer may know which button is current. An engineer may remember why one screen uses different spacing. An agent needs that information somewhere it can read. If the rules live in people’s heads, the team keeps explaining them through correction passes.

I have worked on different parts of this problem at Clerky, QBench, Omnisafe, and Finiti Legal. The starting points varied: an existing product with inconsistent components, an engineering team moving to coding agents, a large enterprise prototype, and a product being built from the beginning.

The recurring work was making decisions explicit and getting design and engineering to use them together.

An agentic workflow lets AI carry out defined tasks using your shared system, with people setting direction and checking the results.

For a Head of Design or CTO, the first question is where that shared system is reliable enough to support a real task.

## What the agent needs to know

At Clerky, I built a three-tier token system: primitives, semantic tokens, and component tokens. Figma components were bound to the semantic layer. I wrote documentation for the components and tokens so agents could read their structure and intent.

The purpose was practical. A component should declare what it needs. Its states and token bindings should be clear. An agent should have enough information to use it without inventing missing structure.

That work was validated at pilot scale on the Documents App. It gave us a defined area in which to test the model. It does not establish that the approach has been rolled out across the whole platform.

Tokens, components, and code each carry part of the product’s rules. The team needs to define which source governs a decision and how changes reach the others. Otherwise, three well-maintained libraries can still disagree.

My setup includes Claude Code, Codex, Figma console MCP, GitHub, and Linear. The work those tools can do depends on how clearly the system describes the product.

## Start with the inconsistency you already have

At QBench, colors, spacing, and components had multiplied without consistent design ownership. Each new feature meant reconstructing decisions that had never been written down.

My first work was auditing and consolidating that system. I built a semantic token architecture across multiple libraries and defined components such as buttons, badges, and action links, including their states and behavior.

I also reorganized the Figma libraries so people could find components by function. Findability is part of reuse. A component that nobody can find will be rebuilt, whether the person doing the work is an engineer or an agent.

This is where I would begin with an established product. Follow one feature through design, implementation, and review. Look for the decisions people have to explain again: which component to use, what happens on error, whether a pattern is an exception or an old version.

Those questions give you a concrete list of things to resolve before automating the work.

## Move through one real flow

The migration needs a small enough scope to expose problems without making every existing inconsistency part of the same project. I would work through it in five steps.

**1. Choose a representative flow.**

Use a flow with real states and existing components. Define its boundaries and what completion means. Clerky’s Documents App gave the token and component model a specific place to be validated. At QBench, I ran a token migration pilot ahead of a wider rollout.

A pilot should leave the team with a clear answer about that scope: what worked, what required correction, and what needs to change before the next flow.

**2. Reconcile its design and code.**

Check names, variants, tokens, and behavior. Make the mapping explicit where Figma and code differ. Decide which existing patterns belong in the flow and which need replacing.

At QBench, I proposed Code Connect as a shared contract between Figma and engineering. That proposal belongs in the migration work; it still needs implementation and validation before it can be described as an automated outcome.

**3. Write the task around the product’s rules.**

Give the agent the relevant components, expected states, constraints, and acceptance criteria. Include how it should handle a gap: should it stop, ask, or implement an agreed fallback?

Document ownership too. Someone needs to decide whether a new variant belongs in the system. Without that decision, each task can leave behind another exception.

**4. Review design and behavior together.**

At Clerky, I defined blocking, architectural, and minor defect categories. Zero blocking defects was the acceptance gate for the pilot. That is a standard for evaluating work, rather than a claim about the pilot’s measured defect count.

Design and engineering need to inspect the same result. Review the visible interface alongside keyboard behavior, error states, responsiveness, and integration. The CSS slot issue is one example of why a plausible output still needs architectural review.

**5. Fix the cause before expanding.**

When review finds a problem, trace it back to the task, documentation, component, or code. Update the shared rule where possible. Then evaluate the next task against that change.

Measure the full path to accepted work, including corrections. A fast first output can still create a slow delivery process. Review rounds and recurring defects are useful evidence when deciding whether to expand.

## Scaling means shared behavior too

Omnisafe involved 16 modules covering work such as policies, claims, appointments, and client records. I mapped how work moved between them before designing the screens.

The system used published libraries: primitive and semantic tokens, components consuming those tokens, and screens consuming those components. The prototype used those libraries too. A token or component change could update the screens that depended on it.

We tested the system with employees before engineering started. That is the supported result: a connected system that could be reviewed while it was still editable.

For a larger product, this matters because a shared decision has consequences beyond the screen where it starts. Teams need to see those consequences before accepting the change.

QBench’s status workflow work shows the same need at the behavior level. A status change could start from eight places, including interface screens, imports, automations, and API endpoints. I designed a common model for validation and recording, including required fields, comments, signatures, and PIN confirmation where needed.

An agent implementing one surface needs that common model. Matching the component styling alone would leave the harder product decision unresolved.

## Watch what correction passes are telling you

The Clerky CSS slot bug gave me a useful rule: when an agent guesses incorrectly, check what the system left open to interpretation.

Fixing the output gets the task moving. Fixing the architecture gives later tasks a clearer starting point.

The same applies when an agent creates a new component instead of using an existing one. Was the component documented? Could it be found? Did it support the required state? Each answer points to different work.

Avoid claiming success from generation alone. A first implementation, a reviewed implementation, and a merged feature are different milestones. Report the one you actually reached. Keep permissions appropriate to the task and retain human review for changes that affect shared behavior.

## Startups can keep the system small

At Finiti Legal, I built the design system in Figma, moved into the codebase, and shipped features as code. The work went from the first discovery call to a shipped v1 in under six months.

That timeline does not measure time saved by agents. It shows design and implementation working closely from the beginning. A startup can do that with a small component library and clear conventions, then add structure as the product grows.

## Bring one flow to the audit

If your team is considering this move, bring one recent feature to a **30-minute workflow audit with me**: its Figma flow, the corresponding implementation, and the corrections it needed.

We’ll trace where the handoff broke down, check how its tokens and components map to code, and identify what an agent would have to guess today. You’ll leave with a suggested first pilot, the gaps to resolve before running it, and a way to evaluate the result.

**Book a 30-minute workflow audit with me.**
