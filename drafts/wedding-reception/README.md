# Wedding reception

This is the original B6 and B6Final activity from BiasLab revision `3082abd`. The draft is separate from the current workshop.

## Try it

Open `index.html` with its neighbouring stylesheet and assets folder in place. Choose a counter and a dish, confirm, read the message, then select **Hide message**. Leave the tab open and return later for the final question. The preview compares the two responses privately. Reloading clears the run.

To try a specific story, expand **Facilitator controls**, choose the message and select **Restart preview**. The counter choice is independent of the assigned story. The preview needs no sign-in and writes no workshop data.

## Reuse in a workshop

- Keep `js/wedding.js`, its `js/core.js` dependency, the three images in `assets/` and the rules in `wedding.css` together. The preview embeds a copy of the JavaScript for offline use. Use the original modules for integration.
- For the original presenter, participant and projector wiring, inspect `git show 3082abd:js/app.js`, along with `js/modules.js`, `js/results.js` and `js/presentation.js` at the same revision. The original integration tests are preserved in `test/wedding.test.js.txt`.
- Start with B6 before A1. Run B6Final after E1 in the same session, with the same participants. Only confirmed opening choices qualify. Compare the same dish, a different dish and “I don’t remember” among final respondents in each group. Exclude skips. Keep individual answers private.
- In the original version, the illness message repeats the selected dish. This extra reminder can influence recall. Discuss it during the reveal or remove the repetition before conducting a new comparison.
