# How to move design and engineering to an agentic workflow

Take the last feature your team shipped. Put the approved design beside the implementation and open the review comments.

How much of that conversation was about the product? How much was explaining spacing, finding the right component, filling in missing states, or correcting something the team had already agreed on?

That second group is a useful starting point for an agentic workflow. It shows where your system relies on people repeating decisions.

An agentic workflow lets AI carry out defined tasks using your shared system, with people setting direction and checking the results.

For design and engineering, that could mean implementing a flow from an agreed specification, updating components, or applying a shared pattern across screens. The agent needs access to the decisions behind that work. When those decisions are missing or contradictory, someone still has to resolve them.

You can start improving this without replacing your stack or pausing delivery. Choose one flow, make its rules clear, and test whether an agent can follow them. Here is how.

## 1. Audit one recent feature

Choose a feature that is complete enough to inspect. Gather its design, implementation, ticket, and review comments. Ask a designer and an engineer to walk through it together.

Write down every point where someone had to ask, explain, or correct something. Give each issue a cause:

- **Missing decision:** an error state or responsive behavior was never defined.
- **Conflicting sources:** the design and code used different variants or tokens.
- **Hard to find:** the right component existed, but the team could not locate it.
- **Product judgment:** the team still needed to decide how the flow should work.

This distinction helps you choose the next action. Missing states need definition. Conflicting sources need reconciliation. Product questions need a person who can make the decision.

Record a simple baseline too: elapsed delivery time, review rounds, and recurring corrections. Use the records you have. If a number is an estimate, label it.

Your output is a short list of gaps in a real workflow. That is more useful than a general assessment that the team needs better documentation.

## 2. Choose a pilot with clear boundaries

Pick a flow that uses existing patterns and includes enough behavior to test the approach. An edit form with validation, loading, success, and error states is a reasonable candidate.

Avoid starting with a flow whose product requirements are still being debated. You need to know whether the agent followed the specification, which is difficult when the specification keeps changing.

Write a short pilot brief:

- Which screens and states are included?
- Which parts of the product can change?
- Which existing components should be used?
- Who reviews the result?
- What must pass before the work is accepted?

Keep the scope small enough that the same designer and engineer can review the whole result. Leave the rest of the product in its existing delivery process while you learn.

## 3. Make design and code agree within that scope

List the components and tokens the pilot needs. Compare their design definitions with their code implementations.

Check names, variants, spacing, typography, interaction states, and responsive behavior. Include keyboard use, focus, validation, and errors. A visual match covers only part of the work.

You do not need to resolve every inconsistency in the product. Resolve the ones the pilot depends on and record anything outside its scope.

Define which source governs each decision. For example, the repository may govern component behavior and its public API, while the shared design library documents approved visual patterns. Token changes need an agreed path into both.

The exact arrangement can vary. What matters is that a designer, engineer, and agent can find the same answer.

Name an owner for shared changes. If a task needs a new button variant, someone should decide whether it belongs in the library. Otherwise, every implementation can quietly expand the system.

## 4. Give the agent a task it can evaluate

“Build this screen” leaves too much open. Write the task around the existing system and the expected behavior.

For an edit form, a useful brief might say:

> Implement the account edit flow using the existing form, input, button, and notification components. Include validation, saving, success, and server-error states. Use the project’s tokens. If an existing component cannot support a required state, report the gap before adding a variant. Follow the repository’s checks and submit the change for review.

Attach the relevant design, requirements, component references, and repository conventions. Keep the instructions specific to the work; avoid burying the important rules in a long document.

Tell the agent what it may change and when it should ask for a decision. Give it the access required for that task. Keep approval for merging or releasing with the people responsible for the product.

My setup includes Claude Code, Codex, Figma console MCP, GitHub, and Linear. You can apply this method with your current tools. Clear inputs and review criteria are the important part.

## 5. Review the result together

Have design and engineering review the same working implementation. Product should join when a question changes the intended flow or acceptance criteria.

Use three checks:

- **Product:** does the flow do what was agreed, including failure and recovery?
- **System:** does it reuse the intended components, tokens, and patterns?
- **Implementation:** does it integrate correctly and meet the team’s accessibility and technical requirements?

Separate blocking defects from architectural issues and minor corrections. Agree on the acceptance gate before reviewing the result.

Then inspect the corrections themselves. If the agent invented spacing, was the token mapping available? If it added a component, could it find the existing one? If it missed an error state, was that state in the brief?

Fix the output, then fix the shared source that allowed the mistake. That gives the next task a better starting point.

## 6. Measure accepted work, then expand

Compare the pilot with your baseline. Include time spent preparing the task, reviewing the result, correcting it, and integrating it.

A quick first output can still require substantial cleanup. Track how long it takes to reach accepted work, how many corrections repeat, and whether the result follows the shared system.

If preparation was expensive, ask whether it created reusable components or documentation. That work may help later tasks, but you need another task to test that assumption.

Expand to a related flow when the pilot gives you enough evidence. If the same gaps keep appearing, resolve them before increasing the scope. Keep a short record of changes to the workflow so you can tell which change helped.

## How this helps a larger product scale

A useful agentic design system makes shared decisions available across teams. When a component changes, teams should be able to see which flows depend on it and review the effect.

Shared behavior matters as much as shared styling. Consider a status change available from a detail page, a bulk action, an import, and an API. If those paths require different validation by accident, generating each interface faster will preserve the inconsistency.

Define the common behavior first. Then let each surface use it according to its context.

There are related examples in the QBench, Clerky, Omnisafe, and Finiti Legal case studies: legacy-system consolidation, an agent-ready component pilot, connected libraries across 16 modules, and design moving into shipped code. They show different starting points rather than one template every company should follow.

## Keep the startup version small

A startup can begin with a small component set, shared tokens, repository conventions, and one review process. Keep design and implementation close enough that changes reach both. Add structure when repeated work shows where it is needed.

## Use a call to decide what comes next

You can use this guide to run a first review with your team. Start with one shipped feature and identify the decisions an agent would have to guess.

If you want help assessing what you find, **book a 30-minute workflow audit with me**. Bring one representative flow, its design and implementation, and a few examples of review or rework. We’ll look at how your current stack connects design to code, discuss the gaps, and identify a sensible first pilot.

You’ll leave with a clearer view of what is ready, what needs attention, and how to evaluate the next step. If further work would help, we can discuss it from there.

**Book a 30-minute workflow audit with me.**
