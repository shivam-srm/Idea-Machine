# Idea Machine

Developed by **Creative Mindset**. A single-page YouTube copywriting studio for songs and films. Open [the walkthrough](HOW_IT_WORKS.md) for a short pitch, a demo and the workflow from input to clipboard.

## Run locally

Use Node.js 24 and npm. Start in the project directory.

```sh
npm ci
npm run setup:model
npm run build
npm start
```

Visit [http://localhost:3000](http://localhost:3000). The server listens on all interfaces. To use another port, set `PORT` in the environment. Rebuild after frontend changes and restart after server changes.

The model setup script downloads [Qwen2.5 1.5B Instruct Q4_K_M](https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF) once, verifies its SHA-256 digest and stores it in `models/qwen.gguf` (986 MB). The model is excluded from source control. Local mode requires a supported CPU binary for node-llama-cpp. The preview runs on Linux x64. Inference time depends on the machine. All fonts, icons, artwork and model inference are local to the running app in this mode.

## Optional hosted generation

To use OpenAI instead, skip the model download and set `OPENAI_API_KEY` in an untracked `.env` file on the server. The default is `gpt-4o-mini`. Set `OPENAI_MODEL` for another Chat Completions model supporting strict JSON Schema. Hosted requests send the brief to OpenAI and may incur charges. Installing both providers enables local fallback. Keep credentials out of the browser and version control.

This build is intended for a private demonstration. It processes one generation at a time and has no account system. Add authentication, usage quotas and capacity controls before exposing a paid endpoint publicly.

## Architecture

- React and Vite serve a responsive form, a draft editor, a clipboard workflow and a browser-local library.
- Express serves the built client and `POST /api/generate`. Zod validates both the input and the generated text. See [server/generate.js](server/generate.js) for the prompts, constrained JSON schema and model selection.
- The browser requests newline-delimited JSON for progress events. Other API clients get a JSON object by default. Closing the request aborts generation. The local model session is reset between drafts.
- The client keeps up to 30 history entries plus bookmarked drafts in local storage. No server-side history database is required.

Example request for the API

```sh
curl http://localhost:3000/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"type":"Film","topic":"A robot tends the last garden on Earth","tone":"Cinematic","format":"Short film"}'
```

The response includes `titles`, `description`, `hashtags` and `source`. The initial Tokyo example is built in. Press Generate ideas to run inference.

## Verification

Run `npm test` for API and validation tests. Run `npm run test:ui` for a headless Playwright workflow using a controlled provider. Use `CHROMIUM_PATH` to specify your Chromium executable or install Playwright Chromium. Run `LIVE_URL=http://localhost:3000 node tests/browser.js` against an already running local model to exercise actual inference.

## Publishing guidance

The design follows YouTube Help on [video settings](https://support.google.com/youtube/answer/57404), [title writing](https://support.google.com/youtube/answer/12340300), [descriptions](https://support.google.com/youtube/answer/12948449) and [hashtags](https://support.google.com/youtube/answer/6390658). Review AI suggestions against the actual song or film before use. The model can invent details.
