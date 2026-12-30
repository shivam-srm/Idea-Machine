# Idea Machine · Design case study

**A creative brief, three title options and one decision.**

**Project** · Hackathon web application by Creative Mindset<br>
**Scope** · Interaction design, visual identity, responsive UI, implementation and functional testing<br>
**Audience** · Musicians, filmmakers and creators preparing YouTube uploads

![The desktop studio with a music brief on the left and editable options on the right](images/song-studio.png)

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

The preview shows one thumbnail and three radio choices. Switching the title holds the image constant. A character count sits next to each option. The preview limits the visible title to two lines so a long ending can disappear. **Copy selected kit** preserves the complete title even if the preview truncates it. The image is a browser object URL that the app releases when the dialog closes.

## What changed during development

| Observation | Design response |
| --- | --- |
| An empty form made the output difficult to anticipate. | Include editable Song and Film examples. Mark them **Example** to distinguish them from generated drafts. |
| Early tests produced variations of the same phrase. | Request five angles, then rank candidates and discount repeated words and structures. |
| A local language choice returned an English answer for a Hindi request. | Replace that unreliable control with a video format specific to the selected medium. |
| Local generation could take several seconds. | Keep the existing draft visible, show progress stages, and offer cancellation. |
| At small widths, numbers broke onto separate lines. Tablet checks also exposed horizontal overflow. | Give the track numbers fixed space, stack the cards on narrow screens and test the layout at ten widths. |
| Copying every alternative left more work at upload time. | Keep **Copy all** for brainstorming and add **Copy selected kit** for a final choice. |

## Visual language

The black background and bright green controls take inspiration from music streaming interfaces. A cassette and record introduce Song mode. A clapperboard and film reel introduce Film mode. The custom SVG controls repeat the mixer, tape and record motifs at a smaller scale.

- **Anton** gives the headline and title numbers the proportions of a concert poster.
- **Inter** keeps labels, longer drafts and editing controls readable at smaller sizes.
- **Green** signals selection and action. Icons, pressed states, text labels and radio controls give additional cues.
- **Motion** marks changes. The clapper snaps when Film is selected, progress bars move during generation, and the title rows arrive in sequence. The interface honors reduced-motion settings.

![Film mode with a different brief and a time-travel sample](images/film-studio.png)

## Small screens and keyboard use

On desktop, the brief and draft remain side by side. Narrow layouts stack them and move focus to the completed draft. Ctrl or ⌘ + Enter runs generation from the topic box. Escape closes dialogs, and keyboard users can move between preview options with arrow keys.

<p align="center"><img src="images/mobile.png" alt="Film mode stacked on a 390-pixel-wide phone" width="320"></p>

## Evidence and next study

The [browser checks](../tests/browser.js) exercise viewport widths, typography, motion preferences, preview selection, thumbnail loading, clipboard contents, cancellation and saved drafts. The [API tests](../tests/provider.test.js) cover provider settings, credential isolation, rate limits and title selection. These checks establish functional behavior.

For a usability study, give creators one track or film brief and a thumbnail. Ask them to prepare a title, description and hashtags without instructions. Observe whether they find Preview, notice truncation and copy the intended fields. Compare completion time and copy errors with a version that offers only Copy all. Ask what made their final choice feel right.

[Return to the project](../README.md) · [Try the demo workflow](../HOW_IT_WORKS.md)
