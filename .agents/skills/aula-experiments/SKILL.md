---
name: aula-experiments
description: Design or test a hands-on lab, draw-first prediction, reverse problem or reconstructable watercolor sequence for Aula chat, tutoring or course authoring. Use when an Aula activity should let a student predict an outcome or recall a process.
---

# Aula experiments

Identify one relationship a student can test. Preserve their language and the assumptions in their materials. Choose an entry in [the tested requests](references/requests.json) and adapt it to the question.

- Look for `simulate` first for simple scenes. Supply title, input, output and either paired stages/results arrays or min, max and a formula in x. For a second slider add second, kMin, kMax and use k too. Use type=scene with those fields inside write_lesson. Check both endpoints and all requested controls.
- For any new subject start with `compose_visual` and `{"kind":"scene","title":"A garden","labels":["Water","Plant"],"assets":["rain","sprout"],"responses":[{"rule":"more","effect":"grow","frames":["seed","sprout","tree"]}]}`. Adapt labels, captions and assets. For a time sequence set `controls[0].stops` and matching response `states`. For a measured relationship supply finite control bounds and a response rule in x, k or earlier results a–d. Never invent measurements. [More recipes](../../../docs/LABS.md#scenes-for-any-subject).

- For direct manipulation use `compose_visual` with `{"kind":"lab","experiment":"solar"}` or swap in `balance`, `dilution`, `area`, `wave` or `growth`. Invite the student to pin a reading and vary one control. Use `experiment:"curve"` with a finite formula in x and optional k, giving the range of each. For a qualitative comparison use `choices` with decision labels and hypothetical outcomes in captions. See [examples](../../../docs/LABS.md).
- For a draw-first prediction about direct sunlight, a cone filling from its tip, square area or illumination from a point source, use a `prediction` world. Each world owns its units, formula and interval. Use a different representation if the source describes a different setup.
- For a given smooth function use `prediction` with `formula`, `xMin` and `xMax` instead of a world. Use radians. Aula supplies both endpoints, compares the sketch locally and offers a reverse question on strictly monotone samples. Choose an interval with one trend for inverse practice. For a discontinuity or several curves use an ordinary plot.
- For a process with meaningful order, use `film`. Pair each asset with a distinct short title and a single caption explaining the transition. Leave ordering cues like “first” and “3.” out of the titles. The player shuffles these for recall and can return to the first difference.

With Aula tools, pass one request to `compose_visual`. Read the returned problems and correct the indicated fields. When `shown` is true, invite a prediction, then wait for the student's observation. Keep the answer out of the title and the surrounding prose. In course authoring, insert the returned `block` as a lesson block and use the course checker. A sketch stays local. Never claim to see or grade it without a student report.

Without the tool, prepare a request for the author and describe the expected interaction. To validate a new example in the Aula repository, add the request to the reference array and run `npm run test:visuals`. This exercises the actual tool, course codec and playback engine. Validate the subject matter separately.

For a small-model regression, exercise the entire assistant with the [local chat checks](../../../docs/LABS.md#repeat-the-local-checks). Give an ordinary request in the student's language. Check the actual control labels, both endpoints, an interior value and whether each control affects the intended output. For ordered stages, compare the displayed answers to the requested order. An accepted tool call alone does not establish that the content is correct.
