# How to move design and engineering to an agentic workflow

Open the last feature your team shipped. Put the design next to the implementation and read the review comments.

You will probably find a mix of product decisions and things the team had already decided: which button to use, how spacing works, what happens when a request fails. Someone had to explain those things again because the implementation did not have a clear answer.

That is a useful place to start with agents. The review comments show what your workflow leaves to interpretation.

An agentic workflow lets AI carry out defined tasks using your shared system, with people setting direction and checking the results.

In practice, an agent might implement a flow, update a component, or apply an existing pattern across several screens. It needs to know which rules to follow and where to find them. If those rules disagree, the team still has to resolve the disagreement.

For a Head of Design or CTO, the first useful move is to choose one part of the product and make that agreement clear. You can do this alongside normal delivery, using the stack you already have.

## Start with the work your team keeps correcting

Sit down with a designer and an engineer and follow that recent feature from design to release. Keep the ticket, design, code, and review comments open. Look at where the work went back for another pass.

Was an error state missing? Did the design use a component that no longer matched the code? Did someone build a new pattern because the existing one was hard to find?

These problems need different fixes. A missing state needs a decision. A mismatch needs reconciliation. A component that nobody can find needs a better place or name. If the team was still debating the flow itself, that needs product judgment before an agent can implement it reliably.

Write down the few problems that repeated. Record the review rounds and delivery time if you have them. Estimates are useful too, as long as you label them. This gives you something concrete to compare against later.

At QBench, the starting problem was a system that had grown without consistent design ownership. Colors, spacing, and components had drifted apart. Consolidating those decisions was part of preparing the product for a more connected workflow.

Your starting point may be smaller. One form that needs the same corrections every time can tell you plenty.

## Choose a flow you can finish and review

Use the problems you found to choose a pilot. Pick something familiar enough that the team knows what good looks like, with enough behavior to make the test meaningful.

An edit form is a useful example. It has inputs, validation, saving, success, and failure. It touches several components without requiring you to redesign an entire application.

Keep the boundaries clear. Agree on which screens and states are included, what the agent may change, and who will review the result. Decide what must pass before you call the work complete.

If the requirements are still moving, settle them first or choose another flow. Otherwise, you will struggle to tell whether the agent failed to follow the brief or the brief changed underneath it.

A pilot gives you a place to learn. Clerky’s token and component model was validated on the Documents App at pilot scale. That is a useful scope: a defined part of the product where the team can inspect the approach before extending it.

## Make the design and code agree where it matters

Before you give the flow to an agent, compare the components it needs in Figma and code. Check their names, variants, tokens, and behavior. Include focus, keyboard use, loading, validation, and errors.

You will find differences. Resolve the ones the pilot depends on and record the rest. Trying to clean up the whole product at once can turn a manageable test into a migration with no clear end.

Be explicit about which source governs each decision. The repository might define component behavior and its API, while the design library shows approved patterns. Token changes need a path into both. The arrangement can vary, but the answer should be easy for the team to find.

Give shared changes an owner. If a flow needs a new variant, someone should decide whether it belongs in the system. Otherwise, each task can leave behind another exception.

Findability matters here. Organize components around the work they support. A component that exists but cannot be found will keep being rebuilt.

My setup includes Claude Code, Codex, Figma console MCP, GitHub, and Linear. The same preparation applies with other tools. The agent needs a system it can read and use consistently.

## Give the agent the decisions, then the task

“Build this screen” asks the agent to fill in too much. A useful brief names the existing components, describes the behavior, and tells it what to do when the system has a gap.

For the edit form, you could write:

> Implement the account edit flow using the existing form, input, button, and notification components. Include validation, saving, success, and server-error states. Use the project’s tokens. If a component cannot support a required state, report the gap before adding a variant. Run the repository’s checks and submit the change for review.

Attach the relevant design, requirements, and component references. Keep the important instructions close to the task. A long document helps only if the agent can find the rule that applies.

Also define its limits. Be clear about what it may change and when it needs a person to decide. Give it the access required for the work, with merging and release handled through your existing review process.

This preparation takes time. Keep track of it. You want to know whether it creates reusable context for later work or has to be repeated for every task.

## Review the implementation and learn from the corrections

Have design and engineering review the same working result. Bring product into questions that change the intended flow.

Check whether the flow works as agreed, whether it uses the shared system, and whether it integrates correctly. A screen can look right and still miss an error state or keyboard behavior.

Agree on how you classify problems. Separate issues that block acceptance from architectural problems and minor corrections. Clerky’s pilot used defined defect categories and a zero-blocking-defect acceptance gate. The point is to give reviewers a common standard before they assess the output.

Then look at what the corrections reveal. If the agent invented spacing, could it read the token mapping? If it created a component, could it find the existing one? If it missed a state, was that state defined?

At Clerky, review caught a component inferring a CSS slot that should have been declared. The fix went into the architecture. That is the habit worth building: correct the result, then improve the shared source so the next task has a clearer answer.

Compare the full path to accepted work with your baseline. Include preparation, review, corrections, and integration. Fast generation is one part of that path.

Try a related flow once the first result gives you enough confidence. If the same corrections repeat, resolve their cause before expanding. A brief record of what you changed will help you see what actually improved the workflow.

## Carry the rules across the product

As you expand, shared behavior becomes as important as shared components. A status change might start from a detail screen, a bulk action, an import, or an API. Those paths need a common model for validation and recording.

That was the problem behind QBench’s status workflow work. Defining the common behavior gave each surface the same underlying rules. An agent implementing one surface needs those rules alongside the visual design.

Shared libraries also help teams see the reach of a change. At Omnisafe, a connected prototype covered 16 modules and consumed the published component and token libraries. Changes could propagate through the screens, keeping the system testable before engineering began.

For a growing product, this is useful preparation: understand what depends on a shared decision, then review the change across those dependencies.

Startups can keep this smaller. Begin with the components you use, shared tokens, and one clear review process. Keep design and code close as the product grows. The Finiti Legal case study shows that approach from design into shipped features.

The case studies offer different examples to explore. Your first pilot should come from the gaps in your own workflow.

## Find your first pilot

You can start with one feature and a conversation between design and engineering. Find what the team keeps explaining, make those decisions explicit, and test a bounded task.

For help choosing where to begin, **book a 30-minute workflow audit with me**. Bring one flow, its design and implementation, and a few review comments. We’ll identify what an agent would have to guess, assess what is ready, and choose a practical first pilot.
