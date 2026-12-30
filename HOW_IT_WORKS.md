# Idea Machine

## A short pitch for the demo

> Imagine you’ve finished a short film and you’re stuck on the title. How do you tease the mystery without spoiling the ending? I’ll give Idea Machine one sentence about the film, pick a tone and show you three ways to introduce it on YouTube. We can edit the description, copy a title and save the other ideas for later. The same workflow works for a song.

## Try it

For a [24-second walkthrough](docs/images/idea-machine-demo.mp4), watch the Film example go from three titles to one upload kit. To follow along without an API key, choose **Film** and jump to step 4. Generating new text in step 3 requires a [configured provider](README.md#use-openrouter-for-free).

1. **Start with the example.** The Tokyo night drive draft is a built-in sample. Choose **Film** and enter “A night bus driver finds a letter addressed to herself, dated ten years from now.” Or use **Surprise me** to fill in a suggested topic for the selected content type.
2. **Set the direction.** Choose **Mysterious** for Tone and **Short film** for Video format. For a song, you could try **Chill** and **Live performance**. Leave the format on **Auto** to describe the song or film without narrowing it to a specific format.
3. **Generate ideas.** Click the button or press Ctrl + Enter (⌘ + Enter on Mac) in the topic box. Your previous draft stays visible while you wait. You can cancel without losing it. When the new draft appears, the badge identifies the AI that wrote it.
4. **Make it yours.** Compare the three titles. Use the pencil to edit any title, the description or the hashtags, then choose **Save changes**. Check names, credits and spoilers before publishing. The AI only has your written brief.
5. **Compare and copy.** Choose **Preview** to try each title with a thumbnail. **Copy selected kit** copies just the chosen title, description and hashtags. Your image stays in this browser until the preview closes. Use a copy icon for one title, the description or the full hashtag list. Click a hashtag to copy just that tag. **Copy all** puts all three titles on separate lines, followed by the description and a space-separated line of hashtags, with blank lines between sections. For a YouTube upload, choose one title. Nothing is published automatically.
6. **Bookmark a favorite.** Open **Saved** or **History** to restore a draft along with the topic, tone and format that produced it.

## How the app turns a topic into a draft

The browser runs a React interface built with Vite. Choose **API settings** to select a provider. With **Custom API** on localhost, the local Node server forwards your brief and key to the public HTTPS endpoint you select. It supports Chat Completions, Responses, Anthropic Messages, Gemini generateContent and direct JSON drafts. Choose **Direct JSON draft** if your service accepts the four brief fields and writes its own draft.

**Local API** and **Custom API** on static hosting send requests directly from your browser, which requires CORS support. The app keeps the key in memory until you reload the page, change endpoints or switch providers.

With **App server**, the browser sends the content type, topic, tone and video format to the app’s Express server through `POST /api/generate`. The steps below describe this server route.

**Input checks.** The topic can be up to 300 characters and must contain a letter or number. The server uses Zod to verify the input, including whether the video format fits the content type. For example, a trailer belongs to Film and a remix belongs to Song.

**AI generation.** The server combines your brief with writing instructions. In local and chat modes, it asks for five possible titles, a conversational description and five relevant hashtags. The title prompts cover search terms, a question, a visual detail, a personal line and a poetic angle. The progress indicator follows the local model as it works. The results appear in sequence, and system settings for reduced motion are respected.

| Configuration | How it works |
| --- | --- |
| Custom API | Configure a chat-compatible provider or an API that takes the four input fields directly. See the [deployment guide](DEPLOYMENT.md). Custom settings take priority. A direct API supplies its own writing instructions. |
| Local AI | With the local model installed and no hosted provider, the server runs Qwen2.5 1.5B Instruct through `node-llama-cpp`. The model runs on the machine hosting the app. |
| OpenAI | When `OPENAI_API_KEY` is configured on the server, the server sends the brief to OpenAI’s Chat Completions API first. The key stays on the server. If that request fails or produces invalid output, the server tries the installed local model if time remains. |

**How the three titles are chosen.** At startup, a small ranking model learns from 22 original pairs of stronger and weaker titles. When it gets more than three candidates, it considers the topic, length, phrasing and signs of hype. As it selects, the app discounts similar wording. For example, “I Missed My Exit on Purpose” offers a personal angle alongside “Midnight in Tokyo | A Synthwave Night Drive.” This training applies to the title selector. The underlying language model keeps its original weights. The app does not use your drafts as training data.

**Output checks.** The server checks for three distinct titles of up to 100 characters each and a description of 12 to 4,200 characters. It cleans and deduplicates the hashtags, keeping three to five. If the local model returns malformed or invalid text, the server can retry once. The editor allows you to customize the list to between one and ten unique hashtags.

**If something goes wrong.** A server with a local model handles one generation at a time. Hosted-only instances allow four simultaneous requests. If it’s busy, wait a few seconds and retry. If generation fails, the previous draft stays on screen and the app shows an error. You can simplify your topic and try again.

## Where drafts go

**History** keeps up to 30 recent drafts. **Saved** keeps bookmarks independently. Removing a draft from History leaves its bookmark intact, and removing a bookmark leaves any History entry intact. Editing a generated draft updates that entry. Editing the built-in example creates a new draft in History.

Both lists use the current browser’s local storage for this site. They don’t sync across devices. Clearing site data can erase them. If browser storage is unavailable, changes last only until reload. Copy important drafts somewhere permanent.
