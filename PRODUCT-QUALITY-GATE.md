# Product quality gate — GrowWithHR

## Hero outcome (freeze scope)
A founder with a growing fictional organization can identify one structural or decision-ownership risk, understand the inputs and assumptions behind it, and leave with a concrete next review action. **Do not expand features until the gate below passes.**

## Acceptance criteria
1. First-time visitor finds the Organization & Growth assessment within 30 seconds without help.
2. Completes a realistic fictional scenario on mobile and desktop; no missing steps or trapped controls.
3. Generated report distinguishes **user-supplied inputs**, **rule-based interpretation**, **missing/unknown data**, and **recommended human review**. No legal certification or verified business impact claims.
4. Autosave/recovery, invalid inputs, previous/next navigation, and report generation work in Chrome, Safari, Firefox at 390px, 768px, 1440px.
5. Five independent target users; at least 4/5 complete unaided; median time to useful report <= 7 minutes; at least 4/5 correctly explain the primary finding and its limitation.
6. A reviewer checks at least 10 synthetic scenarios for consistency, edge cases and unsafe overclaims; all high-severity findings resolved.
7. Keyboard-only navigation, focus order, contrast, reduced motion and screen-reader announcements pass manual review.

## Evidence register
- **Implemented:** guided tour, progressive four-stage assessment, report flow, sample report, explanatory product copy.
- **Not established:** independent user success, cross-browser regression, recommendation accuracy against expert judgement, privacy/security audit, measurable customer outcome.
- **Claims allowed:** prototype and fictional examples; decision-support, not professional or legal certification.

## Pilot protocol
Recruit 5 founders or HR leaders who have not seen the product. Give each a fictional 45–100 employee organization scenario. Ask them to locate, complete, interpret and explain the assessment without assistance. Record timestamps, success/failure, confusion, accessibility barriers, and whether their suggested next action matches the report. Collect anonymous ratings of clarity and usefulness (1–5), plus a free-text concern. No real employee data. Obtain consent before recording.

## Release rule
No additional intelligence modules or commercial readiness claims until: no blocker bugs; at least 4/5 unaided success; 10/10 synthetic cases free of high-severity reasoning issues; evidence and limitations visible; owner signs off a dated test record. Failed criteria become prioritized fixes, not marketing claims.
