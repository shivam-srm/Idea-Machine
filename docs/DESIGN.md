# Idea Machine · Design case study

**A creative brief, three title options and one decision.**

**Project** · UI/UX design assignment by Creative Mindset<br>
**Scope** · Interaction design, visual identity, responsive UI, implementation and functional testing<br>
**Audience** · Musicians, filmmakers and creators preparing YouTube uploads

![The desktop studio with a music brief on the left and editable options on the right](images/song-studio.png)

## Try the design in 30 seconds

Open the [running studio](http://localhost:3000/) after [local setup](../README.md#run-locally). The examples below work without an AI key.

1. Choose **Film**. Watch the logo, artwork and controls change together. The film brief and all three title ideas change too.
2. Click **Would You Open a Letter From Your Future Self?** to see the title paired with a thumbnail.
3. Select **The Handwriting Was Hers**. Compare the mystery of the short title with the context in the longer question. Choose **Copy selected kit**.
4. Bookmark the draft, return to **Song** and come back to **Film**. The studio remembers each brief and draft during the session. Open **Saved** to revisit the bookmark after a reload.

The [short walkthrough](images/idea-machine-demo.mp4) shows this interaction with a sample draft and a close-up of the logo animation.

## The design question

How can a creator decide which words belong beside a thumbnail? A list of titles can sound good in isolation. In a feed, a title may repeat the picture or hide the interesting part after a line break.

The project began with a hypothesis that seeing the title and image together would make the decision easier. This is a design hypothesis. No user study or click-through experiment has been conducted.

## One example, three directions

A creator describes a midnight drive through Tokyo set to synthwave.

| Title | What it gives the viewer | What to check in preview |
| --- | --- | --- |
| Midnight in Tokyo \| A Synthwave Night Drive | A place and a genre | Does the thumbnail already say Tokyo? |
| I Missed My Exit on Purpose | A personal story | Is the music context obvious from the image? |
| What Tokyo Sounds Like After Midnight | A question about the city | Will the last words stay visible? |

![Choosing a shorter, more personal title in the mobile feed simulation](images/title-preview.png)

Selecting any title opens the preview with that choice active. Switching titles holds the image constant. A long ending can disappear after two lines, even when the title meets the character limit. The preview measures the rendered text and tells the creator when the ending is cut off. **Copy selected kit** preserves the complete title. The thumbnail stays in the browser until the dialog closes.

## What changed during development

| Observation | Design response |
| --- | --- |
| An empty form made the output difficult to anticipate. | Include editable Song and Film examples. Mark them **Example** to distinguish them from generated drafts. |
| Early tests produced variations of the same phrase. | Request five angles, then rank candidates and discount repeated words and structures. |
| A local language choice returned an English answer for a Hindi request. | Replace that unreliable control with a video format specific to the selected medium. |
| Local generation could take several seconds. | Keep the existing draft visible, show progress stages, and offer cancellation. |
| At small widths, numbers broke onto separate lines. Tablet checks also exposed horizontal overflow. | Give the track numbers fixed space, stack the cards on narrow screens and test the layout at ten widths. |
| Copying every alternative left more work at upload time. | Keep **Copy all** for brainstorming and add **Copy selected kit** for a final choice. |
| Switching from a finished film draft to a song could leave the film’s titles visible. | Keep separate session drafts, including the topic, tone and video format for each medium. |
| A long description pushed the form controls apart. | Show a four-line excerpt with an expansion control. Copying always includes the entire description. |
| Someone trying the studio for the first time may have no AI provider. | Let them explore, edit and save labeled examples. Offer API setup when they request new writing. |
| On a short phone screen, the copy action sat below the visible choices. | Compact the preview and keep the copy action in reach as the options scroll. |

## Visual language

The studio pairs a dark work surface with two visual cues for each medium. Lime controls and a cassette identify Song mode. Violet controls and a clapperboard identify Film mode. Shared panel positions keep editing and copying predictable when the creator changes modes.

- **Anton** gives the headline and title numbers the proportions of a concert poster.
- **Inter** keeps labels, longer drafts and editing controls readable at smaller sizes.
- **Selection** uses icons, pressed states, text labels and radio controls alongside color. The filled primary button draws attention to generation.
- **Motion** connects the mark to the work. Five equalizer bars rise in sequence and a small sparkle appears on load. The animation replays on hover and switches to a repeating pulse while the model writes. With reduced motion enabled, the logo stays still and written progress messages remain visible.

![Film mode with a different brief and a time-travel sample](images/film-studio.png)

## Small screens and keyboard use

On desktop, the brief and draft remain side by side. Narrow layouts stack them and move focus to the completed draft. The first Tab reveals a shortcut to the topic field. Ctrl or ⌘ + Enter runs generation there. Escape closes dialogs, and keyboard users can move between preview options with arrow keys. **Undo** reverses the last removal while History or Saved stays open.

<p align="center"><img src="images/mobile.png" alt="Film mode stacked on a 390-pixel-wide phone" width="320"></p>

## Evidence and next study

The [browser checks](../tests/browser.js) exercise viewport widths, typography, motion preferences, preview selection, thumbnail loading, clipboard contents, cancellation and saved drafts. The [API tests](../tests/provider.test.js) cover provider settings, credential isolation, rate limits and title selection. These checks establish functional behavior.

For a usability study, give creators one track or film brief and a thumbnail. Ask them to prepare a title, description and hashtags without instructions. Observe whether they find Preview, notice truncation and copy the intended fields. Compare completion time and copy errors with a version that offers only Copy all. Ask what made their final choice feel right.

[Return to the project](../README.md) · [Try the demo workflow](../HOW_IT_WORKS.md)
