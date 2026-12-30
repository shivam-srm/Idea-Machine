# Deploy Idea Machine

For **Custom API** or **Local API** in the browser, you can serve the built `dist/` directory on a static host. Append `#custom-api` to the site URL to open the custom provider form. Each visitor supplies their own settings. The provider must allow browser requests from the site.

On [localhost](http://localhost:3000/#custom-api), **Custom API** uses the Node app’s `/api/generate/custom` route. The route requires a same-origin loopback connection, validates the brief and provider settings, and forwards only the key supplied for that request. It accepts public HTTPS destinations and rejects private network addresses, embedded credentials, query parameters, fragments and redirects. For services on your computer, select **Local API**.

For **App server**, use a Node.js 24 web service that can run Express. The browser calls the same origin at `/api/generate` unless you specify a backend URL. A static upload of `dist/` alone cannot run the API.

To pair this service with the GitHub Pages frontend, set `CORS_ORIGIN` to the exact frontend origin (for this repository, `https://shivam-srm.github.io`), configure the provider credentials below on this Node service, and choose **App server** in the frontend API settings with this service's HTTPS origin. Never put the provider key in the browser settings for this setup.

1. Run `npm ci --include=dev` and `npm run build` in the project root.
2. Set `NODE_ENV=production` and choose one provider below. Put the values in your host’s **server environment settings**. For local testing copy `.env.example` to `.env`. Keep keys out of client-side variables, source control and chat.
3. Start with `npm start`. The server listens on `PORT`, default 3000. Apply environment changes with a restart.
4. Use `GET /api/health` for the process health check. It returns `{"status":"ok"}` without spending provider credits. Verify the actual provider separately with a generation request.
5. Serve over HTTPS. Allow at least 85 seconds for a request and disable response buffering if you want live progress through a reverse proxy.

## Option A • OpenAI-compatible API

Use the **full endpoint** supplied by the provider, including the path. Substitute the real hostname and model for these examples.

```dotenv
AI_API_FORMAT=chat
AI_API_URL=https://provider.example/v1/chat/completions
AI_MODEL=your-model-id
AI_API_KEY=your-server-secret
```

The app supplies writing examples and title angles. Chat Completions providers typically return a JSON string in `choices[0].message.content`. If a 400 or 422 response identifies an unsupported optional chat parameter, the app retries once with only the model and messages.

Other values for `AI_API_FORMAT` are `auto`, `responses`, `anthropic`, `gemini` and `direct`. The [format table](README.md#run-locally) shows example endpoints. Set `AI_API_AUTH` to `bearer`, `x-api-key`, `api-key` or `x-goog-api-key` to override the default header. For NVIDIA Qwen4, use `AI_API_URL=https://integrate.api.nvidia.com/v1/chat/completions` and `AI_MODEL=qwen/qwen4-35b-a3b`.

## Option B • Your own REST API

```dotenv
AI_API_FORMAT=direct
AI_API_URL=https://your-service.example/youtube/draft
AI_API_KEY=your-server-secret
```

Your service receives a POST with exactly the four validated fields shown here. It handles its own model and prompt. Leave `AI_MODEL` empty. The URL should point to a separate upstream service, never back to this app.

```json
{"type":"Film","topic":"A lighthouse keeper misses the last ferry","tone":"Cinematic","format":"Short film"}
```

Return a successful JSON response like this one.

```json
{
  "titles": ["Last Ferry | A Lighthouse Short Film", "One Light Still On", "What If the Ferry Leaves Without You?", "I Could See the Boat From Here", "After the Wake Fades"],
  "description": "The last ferry is already a speck on the horizon. This short film stays behind with the lighthouse keeper.",
  "hashtags": ["#ShortFilm", "#Lighthouse", "#LastFerry", "#IslandLife", "#CoastalCinema"]
}
```

Supply 3–10 titles. The app filters invalid titles and duplicates, ranks extra candidates, and returns three. Three valid options keep their original order. Titles must be 2–100 characters each. Supply a description of 12–4,200 characters and 3–5 relevant hashtags. The server discards duplicate tags and broad engagement bait. See [shared.js](shared.js) for tone and format choices.

Remote endpoints require HTTPS. HTTP is accepted only for loopback development. Redirects are rejected. Use credentials dedicated to that endpoint. A configured custom API takes precedence over the built-in providers. The server never forwards `OPENAI_API_KEY` to a custom API.

## Built-in providers and fallback

Without custom variables, `OPENAI_API_KEY` enables built-in OpenAI Chat Completions with a strict schema. Set `OPENAI_MODEL` to override `gpt-4o-mini`. For a hosted-only deployment, skip `npm run setup:model`. Hosted requests have a 30-second timeout, extended to 65 seconds for NVIDIA Qwen4-35B-A3B. Installing the local model enables fallback for a failed or invalid hosted response within the overall 75-second server limit. With no server provider or local model, Express still serves the app and health check. Generation through `/api/generate` returns HTTP 503 with setup guidance.

## Smoke test and access controls

Run this on the service host, using the configured port.

```sh
curl -fsS "http://localhost:${PORT:-3000}/api/generate" \
  -H "Content-Type: application/json" \
  -d '{"type":"Song","topic":"A jazz duet at an empty train station","tone":"Chill","format":"Live performance"}'
```

Verify three titles, a description, hashtags and the expected `source` of `Custom API`, `OpenAI` or `Local AI`. Check that test drafts fit the brief. Do not send sensitive content to an untrusted provider.

Production limits generation to 10 requests per minute per client IP per process. There are four simultaneous slots per hosted-only instance, or one if the local model is installed. Set `TRUST_PROXY_HOPS` only for a known, fixed proxy chain that sanitizes forwarded addresses. The default is zero, so clients behind a reverse proxy may share a quota. The in-memory limit resets on restart and is independent across replicas. Protect paid access with your host’s authentication or API gateway, shared quotas and provider spending limits before public rollout. There is no built-in user authentication.
