<div align="center">

# Idea Machine

**A YouTube writing studio for musicians, filmmakers and video creators.**

One brief. Three title ideas. A description and hashtags you can edit, preview and copy.

[Watch the 24-second demo](docs/images/idea-machine-demo.mp4) · [Design case study](docs/DESIGN.md) · [Walkthrough](HOW_IT_WORKS.md) · [Run locally](#run-locally) · [OpenRouter free setup](#use-openrouter-for-free) · [Deploy](DEPLOYMENT.md)

</div>

![Idea Machine in Song mode, showing the creative brief alongside three titles, an editable description and hashtags](docs/images/song-studio.png)

## Why build it?

A track is finished, the thumbnail is ready, and the title field is still empty. Should the title name the genre, describe a scene, or make the viewer curious?

Idea Machine helps creators compare those choices. For a synthwave track about Tokyo, **Midnight in Tokyo | A Synthwave Night Drive** tells listeners exactly what to expect. **I Missed My Exit on Purpose** invites them into a story. Preview both with the same thumbnail and choose the one that fits the upload.

**Try it without a key.** Choose **Film**, click a title and compare it with the other two in the mobile feed preview. Edit, copy or bookmark the example. Switch back to **Song** to pick up your previous brief. [See the design decisions](docs/DESIGN.md) behind this UI/UX assignment.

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

Click a title to preview it. Try a JPG, PNG or WebP thumbnail up to 8 MB. The image stays in your browser and is released when you close the preview. The fit message checks whether the title is cut off in this two-line simulation. Wrapping on YouTube can vary by device.

### Film mode

![Film mode with clapperboard artwork and a short-film example about a letter from the future](docs/images/film-studio.png)

The screenshots show built-in examples. Generating a draft runs the configured AI provider. [See the phone layout](docs/images/mobile.png) and the [design decisions behind it](docs/DESIGN.md).

## Run locally

Use [Node.js 24](https://nodejs.org/en/download) with npm. For OpenRouter you also need an internet connection. You can skip the local model download and the `.env` file.

**Already running the app?** Go straight to [OpenRouter setup](#use-openrouter-for-free).

Open a terminal or PowerShell and check that both commands print a version.

```sh
node --version
npm --version
```

If you already downloaded the project, extract the ZIP if needed and open a terminal in the folder containing `package.json`. Otherwise, install [Git](https://git-scm.com/downloads) and get the project with these commands.

```sh
git clone https://github.com/shivam-srm/Idea-Machine.git
cd Idea-Machine
```

From the project folder, install the dependencies, build the interface and start the server.

```sh
npm ci
npm run build
npm start
```

Wait for `Idea Machine listening at http://localhost:3000`, then open [Idea Machine](http://localhost:3000/). Keep the terminal open. The message `No server model configured` is expected when you plan to enter your key in **Custom API**.

Press **Ctrl+C** in the terminal to stop the app. Next time, run `npm start` from the same folder. Rebuild with `npm run build` after frontend changes. If PowerShell blocks `npm.ps1`, use `npm.cmd` in place of `npm` for each command.

### Use OpenRouter for free

[Create a key](#1-create-an-openrouter-key) · [Enter settings](#2-connect-idea-machine) · [Try a brief](#3-generate-your-first-draft) · [Choose a free model](#4-choose-a-free-model-and-check-limits) · [Troubleshoot](#troubleshoot-openrouter) · [Optional server setup](#optional-setup-for-keeping-the-key-on-your-server)

#### 1. Create an OpenRouter key

1. Open [OpenRouter API Keys](https://openrouter.ai/settings/keys). Sign in or create an account. Even free models require an API key.
2. Choose **Create Key**, give it a name like `Idea Machine` and confirm. A separate key lets you revoke access for this app independently.
3. Copy the generated key and store it in a password manager. You will need it again after a page reload. If you accidentally share it, revoke it on the same page and create a replacement.

#### 2. Connect Idea Machine

With [the local server running](#run-locally), open [Custom API settings](http://localhost:3000/#custom-api). If the app is already open, click **API settings** in the top bar. On a phone, tap the sliders icon next to the help button.

Choose **OpenRouter Free** under **Quick setup**. This fills in the provider, format, key header, endpoint and model. Check the values below or enter them manually.

| Field | What to enter | What it does |
| --- | --- | --- |
| Generation provider | Custom API | Uses the provider you enter in this dialog. |
| API format | Auto-detect | Recognizes OpenRouter’s Chat Completions endpoint. |
| Key header | Automatic | Adds the `Bearer` prefix to the authorization header. |
| API endpoint | `https://openrouter.ai/api/v1/chat/completions` | This is the [OpenRouter API](https://openrouter.ai/docs/quickstart) address. A model catalog link will fail here. |
| Model | `openrouter/free` | Asks OpenRouter to choose an available free model. |
| API key (if required) | Paste your OpenRouter key here | Paste only the key, without quotes or `Bearer`. |

**Paste the key last**, then click **Save settings**. Changing the provider or endpoint clears the key field. Saving stores the settings in this browser. The key stays in memory until you reload or close the page. To reconnect, open **API settings**, paste the key again and save.

When you generate a draft on localhost, the browser sends the brief and key to the local Node server at `/api/generate/custom`. That server calls OpenRouter, which routes the brief to a model provider. Only enter a key for a trusted endpoint and avoid confidential material in the brief. Keep keys out of URLs, screenshots, chat and Git.

#### 3. Generate your first draft

Saving settings does not contact OpenRouter. To test the connection, choose one row below and enter its details in the app.

| Mode | Topic | Tone | Video format |
| --- | --- | --- | --- |
| Song | A lo-fi piano track with soft rain sounds for late-night studying | Chill | Audio only |
| Film | A train conductor finds a letter from her future self on the last train home | Mysterious | Short film |

1. Choose **Song** or **Film** first. The **Video format** options change with the mode. Enter a topic of up to 300 characters, then select **Tone** and **Video format**.
2. Click **Generate ideas** or press **Ctrl+Enter** (**⌘+Enter** on Mac) in the topic box. The previous draft stays visible while you wait. **Cancel generation** keeps it in place.
3. On a fresh page, look for the **Example** badge to change to **Custom API**. A successful draft contains three titles, a description and three to five hashtags.
4. Use the pencil to edit the text. Open **Preview**, choose a title and click **Copy selected kit** for that title, the description and hashtags. Use **Copy all** in the main view to keep all three options.
5. Open **History** to revisit the last 30 drafts in this browser. Click the bookmark icon on a draft to keep it under **Saved**. Copy important work elsewhere before clearing browser data.

#### 4. Choose a free model and check limits

- **Automatic selection** — Keep `openrouter/free`. The [free router](https://openrouter.ai/docs/guides/routing/routers/free-router) chooses a compatible free model for each request, so style and speed can vary.
- **One specific model** — Browse [OpenRouter models](https://openrouter.ai/models), find a free text model and copy its full ID ending in `:free`. In **API settings**, replace only **Model**, save and generate again. Keep the suffix, since the version without it may cost money. Switch back to `openrouter/free` if the model disappears.
- **Usage limits** — For accounts with no credit purchases, OpenRouter currently lists **20 requests per minute** and **50 requests per day** for free models. Failed attempts can count. Check [current limits](https://openrouter.ai/docs/api/reference/limits) and [pricing](https://openrouter.ai/pricing) before repeated retries.

#### Troubleshoot OpenRouter

| What you see | What to try |
| --- | --- |
| Localhost will not open | Run `npm start` in the folder containing `package.json`. If the interface is missing, run `npm run build` first. Open [server health](http://localhost:3000/api/health). `{"status":"ok"}` confirms the server is running. Generate a draft to check the key. |
| `EADDRINUSE` on startup | Port 3000 is busy. Check whether Idea Machine is already running. If another app uses the port, run `$env:PORT = "3001"` in PowerShell, then `npm start` and open `http://localhost:3001/#custom-api`. |
| Connect an AI provider | Choose **Open API settings** and then **OpenRouter Free**. You can also preview the example without a key. The app keeps your topic while you decide. |
| Could not reach this API or a CORS error | Check the full endpoint above. Open the [local app](http://localhost:3000/) with `npm start` running. A static site calls OpenRouter directly and depends on browser access. Localhost sends the request through Node. |
| 401 or an empty key after refresh | Paste an active OpenRouter key again, choose **Automatic** under **Key header** and save. |
| 402 | Check the model ID, account balance and key spending limits. For free routing, set **Model** to `openrouter/free`. |
| 403 | Check that your key has access to the model and review any account or content restrictions. Try the sample Song brief. |
| 400, 404, 405 or 422 | Copy the endpoint and model ID from the table again. Set **API format** to **Chat Completions** explicitly. If using a specific model, check that it is still available. |
| 429 | Pause before trying again. If the daily allowance is exhausted, wait for it to reset. Creating another key does not reset the quota. |
| Timeout, 5xx or incomplete draft | Wait and try the short sample brief once. If the model repeatedly returns an incomplete draft, try another available `:free` text model. |

#### Optional setup for keeping the key on your server

Use this option on a private server if you want to avoid re-entering the key on each reload. Anyone who can access the generation endpoint can use the server’s quota. Restrict access before sharing the server. See the [deployment guide](DEPLOYMENT.md).

1. In the folder containing `package.json`, create `.env` or edit the existing file. Add or update these entries, replacing the placeholder with your own key. Keep `.env` private and leave `.env.example` free of secrets.

   ```dotenv
   AI_API_FORMAT=chat
   AI_API_URL=https://openrouter.ai/api/v1/chat/completions
   AI_MODEL=openrouter/free
   AI_API_AUTH=bearer
   AI_API_KEY=replace_with_your_openrouter_key
   ```

2. Stop the running server with **Ctrl+C** and run `npm start` again to load `.env`.
3. Open the [local app](http://localhost:3000/), click **API settings**, select **App server**, leave **Backend URL** blank and click **Save settings**. Try the [sample brief](#3-generate-your-first-draft). This mode sends the brief to `/api/generate` and the server adds the key.

### Other custom APIs

Open [Custom API settings](http://localhost:3000/#custom-api). Paste a trusted public HTTPS endpoint, enter the model ID if needed, and add your provider key. Choose **Save settings** and **Generate ideas**. The local Node server sends your brief and key to that endpoint, so the provider does not need to support browser CORS. The app remembers your settings and clears the key on reload or endpoint changes.

| API format | Endpoint example | Default key header |
| --- | --- | --- |
| Chat Completions | `https://provider.example/v1` or the full `/chat/completions` URL | Authorization (Bearer) |
| OpenAI Responses | `https://api.openai.com/v1/responses` | Authorization (Bearer) |
| Anthropic Messages | `https://api.anthropic.com/v1/messages` | x-api-key |
| Gemini generateContent | `https://generativelanguage.googleapis.com/v1beta` plus a model ID, or the full `:generateContent` URL | x-goog-api-key |
| Direct JSON draft | [Your own draft endpoint](DEPLOYMENT.md#option-b--your-own-rest-api) | Authorization (Bearer) |

**Auto-detect** recognizes common model endpoints and defaults to Chat Completions. Select the format and key header manually for other paths. **Direct JSON draft** sends only `type`, `topic`, `tone` and `format`. The service must return `titles`, `description` and `hashtags`. Leave the key blank for services that do not require one.

For **NVIDIA**, paste a Build model page or open [Qwen4 settings](http://localhost:3000/#nvidia) and enter your [NVIDIA API key](https://build.nvidia.com/settings/api-keys). Check the model ID against the provider’s API reference before generating.

Open **API settings** to switch providers. For Ollama, select **Local API**, enable browser origins and use `http://localhost:11434/v1/chat/completions` with the model installed locally.

### App server options

If a provider blocks browser requests or you want the key kept on the server, choose **App server**. Configure a provider below using the [environment template](.env.example) and restart the server. Leave the backend URL blank for same-origin hosting. For a separate backend, enter its origin and configure [CORS_ORIGIN](DEPLOYMENT.md).

For local inference on a machine supported by `node-llama-cpp`, run `npm run setup:model` before starting the server. This downloads [Qwen2.5 1.5B Instruct Q4_K_M](https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF), verifies its SHA-256 digest, and stores the 986 MB file in `models/qwen.gguf`. Local inference runs on the server CPU without an API key.

| Provider | Server configuration |
| --- | --- |
| OpenAI | Set `OPENAI_API_KEY`. The default model is `gpt-4o-mini`. |
| OpenAI-compatible | Set `AI_API_FORMAT=chat`, the full `AI_API_URL`, `AI_MODEL` and the provider’s `AI_API_KEY`. |
| Your own REST endpoint | Set `AI_API_FORMAT=direct`, `AI_API_URL` and an optional bearer key in `AI_API_KEY`. |

Read the [production guide](DEPLOYMENT.md) for API contracts, fallbacks, health checks, request limits and access controls. Deploy the Node service with the built frontend. Keep secrets out of client code. Hosted calls may incur charges.

## How app server generation works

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

The following request requires a configured [app server](#app-server-options) or a local model. To test credentials entered in **Custom API**, use [Generate ideas](#3-generate-your-first-draft) in the browser.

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
