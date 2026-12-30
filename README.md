<div align="center">

# Idea Machine

**A YouTube writing studio for musicians, filmmakers and video creators.**

One brief. Three title ideas. A description and hashtags you can edit, preview and copy.

[Design case study](docs/DESIGN.md) · [Demo walkthrough](HOW_IT_WORKS.md) · [Run locally](#run-locally) · [Deploy](DEPLOYMENT.md)

</div>

![Idea Machine in Song mode, showing the creative brief alongside three titles, an editable description and hashtags](docs/images/song-studio.png)

## Why build it?

A track is finished, the thumbnail is ready, and the title field is still empty. Should the title name the genre, describe a scene, or make the viewer curious?

Idea Machine helps creators compare those choices. For a synthwave track about Tokyo, **Midnight in Tokyo | A Synthwave Night Drive** tells listeners exactly what to expect. **I Missed My Exit on Purpose** invites them into a story. Preview both with the same thumbnail and choose the one that fits the upload.

This project answers a hackathon brief to generate YouTube titles, a description and hashtags from a song or film topic. The design adds a preview so creators can see the words where a viewer might encounter them.

## Creator workflow

| Step | What you do | What happens |
| --- | --- | --- |
| 01 · Brief | Choose **Song** or **Film** and describe the idea in up to 300 characters. | Each mode has its own artwork, example and video formats. **Surprise me** supplies a starting point. |
| 02 · Direct | Choose a tone and format, such as **Chill** and **Live performance**, or **Mysterious** and **Short film**. | The app uses that direction to shape the writing. |
| 03 · Generate | Press **Generate ideas** or Ctrl / ⌘ + Enter in the topic box. | The previous draft stays visible while the next draft is prepared. You can cancel. |
| 04 · Refine | Edit with the pencil and open **Preview**. | Compare three titles with a thumbnail in a simulated two-line mobile feed. |
| 05 · Take it with you | Copy a section, **Copy all**, or **Copy selected kit**. | Take all alternatives or just the selected title, description and hashtags. Publishing stays in your hands. |
| 06 · Revisit | Bookmark a draft or open **History**. | This browser stores the last 30 drafts and keeps bookmarks separately. |

### Compare before you copy

![Preview dialog showing a selected title, its character count and the simulated mobile feed](docs/images/title-preview.png)

Try a JPG, PNG or WebP thumbnail up to 8 MB. The image stays in your browser and is released when you close the preview. The mockup approximates line wrapping and does not predict clicks or show live YouTube analytics.

### Film mode

![Film mode with clapperboard artwork and a short-film example about a letter from the future](docs/images/film-studio.png)

The screenshots show built-in examples. Generating a draft runs the configured AI provider. [See the phone layout](docs/images/mobile.png) and the [design decisions behind it](docs/DESIGN.md).

## Run locally

Use Node.js 24 and npm on a machine supported by `node-llama-cpp`. The local path was tested on Linux x64.

```sh
git clone https://github.com/shivam-srm/Idea-Machine.git
cd Idea-Machine
npm ci
npm run setup:model
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). The model setup downloads [Qwen2.5 1.5B Instruct Q4_K_M](https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF) once, verifies its SHA-256 digest, and stores the 986 MB file in `models/qwen.gguf`. Local inference runs on the server CPU without an API key. A hosted copy of the app still sends your brief to its server.

**Prefer a hosted model?** Skip the model download and configure one of the server options below before starting. Use the [environment template](.env.example) for local testing or the deployment host’s secret settings for production.

Open **API** in the navigation to select the app server, a custom hosted API, or a local API. Custom and local options use an OpenAI-compatible Chat Completions endpoint. Requests go directly from the browser, so the endpoint must allow CORS. The key stays in page memory only and is not saved; use this only on a trusted device. For Ollama, enable its browser origins and use `http://localhost:11434/v1/chat/completions` with the model installed locally.

If a hosted provider blocks browser CORS, choose **App server** instead, host the Node app separately, configure the provider key in the server environment, and enter that server's URL. See [DEPLOYMENT.md](DEPLOYMENT.md) for the `CORS_ORIGIN` setting.

| Provider | Server configuration |
| --- | --- |
| OpenAI | Set `OPENAI_API_KEY`. The default model is `gpt-4o-mini`. |
| OpenAI-compatible | Set `AI_API_FORMAT=chat`, the full `AI_API_URL`, `AI_MODEL` and the provider’s `AI_API_KEY`. |
| Your own REST endpoint | Set `AI_API_FORMAT=direct`, `AI_API_URL` and an optional bearer key in `AI_API_KEY`. |

Read the [production guide](DEPLOYMENT.md) for API contracts, fallbacks, health checks, request limits and access controls. Deploy the Node service with the built frontend. Keep secrets out of client code. Hosted calls may incur charges.

## How generation works

```mermaid
flowchart LR
  A[Creator brief] --> B[Express API]
  B --> C{Validated input}
  C --> D[Local Qwen]
  C --> E[Hosted chat]
  C --> F[Custom REST]
  D --> G[Clean and rank titles]
  E --> G
  F --> G
  G --> H[Edit and preview]
  H --> I[Copy or bookmark]
```

- **Writing.** In local and chat modes the app requests five angles, covering search intent, a question, a visual detail, a personal line and a poetic alternative. Each tone has [writing instructions](server/writing.js). A direct REST provider writes its own copy.
- **Selection.** A small [pairwise ranking model](server/ranking.js) trains at startup on 22 original editorial comparisons. It scores extra title candidates and discounts overlap after each pick. Only the selector learns from these examples. The app leaves the language model weights unchanged and does not train on user submissions.
- **Validation.** [Zod checks](server/generate.js) enforce three distinct titles up to 100 characters each, a description and three to five hashtags. The app removes duplicates and filters generic engagement tags. Review all drafts for accuracy and originality, especially credits, plot details and spoilers.

## Technology

| Layer | Implementation |
| --- | --- |
| Interface | React, Vite, custom SVG icons, CSS transitions and reduced-motion support |
| Typography | Locally served Anton and Inter via Fontsource |
| Server | Node.js, Express, Zod, native fetch and per-IP production rate limiting |
| Inference | Qwen2.5 via node-llama-cpp or a configurable hosted provider |
| Persistence | Browser local storage for drafts and bookmarks |
| Verification | Node test runner and Playwright with Chromium |

## API and testing

`GET /api/health` checks the server. `POST /api/generate` returns `titles`, `description`, `hashtags` and `source`. The browser requests newline-delimited JSON for generation progress.

```sh
curl http://localhost:3000/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"type":"Film","topic":"A robot tends the last garden on Earth","tone":"Cinematic","format":"Short film"}'
```

```sh
npm test
npx playwright install chromium
npm run test:ui
```

The browser suite checks ten viewport widths from 320 to 1440 pixels with a controlled provider. To exercise real inference, start the local server and run `LIVE_URL=http://localhost:3000 node tests/browser.js`. Set `CHROMIUM_PATH` if you use a custom executable.

## Credits and references

Developed by **Creative Mindset**. The project uses original studio artwork generated for this interface and custom-coded SVG controls. YouTube is a third-party platform. Idea Machine has no affiliation with YouTube or Spotify.

The editor draws on YouTube Help for [video settings](https://support.google.com/youtube/answer/57404), [titles](https://support.google.com/youtube/answer/12340300), [descriptions](https://support.google.com/youtube/answer/12948449) and [hashtag guidance](https://support.google.com/youtube/answer/6390658).
