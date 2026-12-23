# Ghostify guide

How to set up AI, and what to expect. The [features](FEATURES.md) page tours everything else.

## AI setup
Each purpose (embeddings, general model, decision model) can use its own provider and model.

### In your browser (default)
Small open models run inside the browser with [Transformers.js](https://huggingface.co/docs/transformers.js) (ONNX Runtime Web). They need no GPU, no Ollama and no API key. No model ships with the extension and nothing downloads on its own: you choose what to download.

| Purpose | Default model | Download (CPU) | Alternatives |
|---|---|---|---|
| Embeddings (semantic search) | [MiniLM L6](https://huggingface.co/Xenova/all-MiniLM-L6-v2) | ~23 MB | BGE small (~34 MB), multilingual MiniLM L12 (~118 MB) |
| General (summaries, tags, Ask) | [SmolLM2 360M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) | ~350 MB | SmolLM2 135M (~135 MB, for low-memory computers), Gemma 3 270M (GPU only, ~265 MB), Qwen2.5 0.5B (~495 MB) |
| Decision (auto-ghostify rules) | [DeBERTa v3 xsmall NLI](https://huggingface.co/Xenova/nli-deberta-v3-xsmall) | ~85 MB | MobileBERT MNLI (~26 MB) |

1. Open **Settings → AI** and turn on **Use AI**.
2. Click **Download** on each row, or **Download all** (about 460 MB for the defaults). The files come from Hugging Face once and stay in the browser's cache. Progress shows on each row, and downloads keep going if you close the settings page.
3. Click **Test** on each row. **Delete** removes a model's files.
4. Optional: under **In-browser models**, pick **GPU (WebGPU)** instead of **CPU** if your browser supports WebGPU. It is faster, but uses different model files, so download again.

Any Hugging Face ONNX repo works too: choose **Other…** in the model list and type its id (`owner/name`).

How it works and what to expect:
- Models run in a worker on an offscreen page (Chrome) or a hidden frame of the background page (Firefox). They stop after 10 idle minutes to free memory.
- A model needs roughly 10–15 times its file size in RAM while it runs. On a computer with 4 GB of RAM, choose SmolLM2 135M.
- Summaries take a few seconds per post on a laptop CPU. The viewer reads at most 6,000 characters of an article with in-browser models (24,000 with others).
- Rule checks use a zero-shot classifier ("This item is about …"), not a chat model. Short topics such as "crypto hype" or "an advertisement" work much better than long descriptions. The rule question in **Settings → Prompts** applies only to System One models.

### Local with Ollama
| Purpose | Default model |
|---|---|
| Embeddings (semantic search) | [`embeddinggemma-2`](https://ollama.com/library/embeddinggemma-2) |
| General (summaries, tags) | [`gemma4:e2b`](https://ollama.com/library/gemma4) |
| Decision (auto-ghostify rules) | [`d3:2b`](https://ollama.com/library/d3) (needs Ollama 0.40.9 or later) |

Any Ollama model with the `decision` capability (for example [`tev1:0.8b` or `tev1:4b`](https://ollama.com/library/tev1), or [`d1-omni`](https://ollama.com/library/d1-omni)) works as the decision model. So does an OpenRouter decision model such as [Jev](https://openrouter.ai/docs/guides/community/jev) (`typesafe/jev-1.14`). Ghostify sends these models System One requests (`/v1/systemone`); any other model gets a chat prompt.

1. Pull the models:
   ```sh
   ollama pull embeddinggemma-2
   ollama pull gemma4:e2b
   ollama pull d3:2b
   ```
2. Let Ollama accept requests from browser extensions. Without this step, the browser console shows a CORS error. Set `OLLAMA_ORIGINS` on the Ollama server that is actually running. If you changed the Ollama URL in Settings, set `OLLAMA_HOST` to the same host and port.
   - **Linux:** the installer runs Ollama as a systemd service, so setting the variable in a terminal has no effect. Run `sudo systemctl edit ollama` and add:
     ```ini
     [Service]
     Environment="OLLAMA_HOST=127.0.0.1:11434"
     Environment="OLLAMA_ORIGINS=chrome-extension://*,moz-extension://*"
     ```
     Then run `sudo systemctl restart ollama`.
   - **macOS:** run the commands below, then quit and reopen the Ollama app:
     ```sh
     launchctl setenv OLLAMA_HOST "127.0.0.1:11434"
     launchctl setenv OLLAMA_ORIGINS "chrome-extension://*,moz-extension://*"
     ```
   - **Windows:** add `OLLAMA_HOST` and `OLLAMA_ORIGINS` as user environment variables, then quit Ollama from the tray and start it again.
   - **No background service:** run
     ```sh
     OLLAMA_HOST=127.0.0.1:11434 OLLAMA_ORIGINS="chrome-extension://*,moz-extension://*" ollama serve
     ```

   To check, run `curl -i -H "Origin: chrome-extension://x" http://127.0.0.1:11434/api/tags`. A `403` response means the running server didn't pick up `OLLAMA_ORIGINS`.
3. In **Settings → AI**:
   1. Turn on **Use AI**.
   2. Click **Test** on each row.
   3. Wait for **Search index** to fill. Ghosts saved before AI was on, or before you changed the embedding model, are embedded in the background, one at a time, whenever no other AI work is waiting. The card shows how many are done, the estimated time left, and why indexing paused (for example, Ollama isn't running). It retries every 5 minutes.

### Bring your own key
1. Pick **OpenRouter**, **Gemini** or **OpenAI** for any purpose. The model box suggests models, and you can type any model id.
2. Paste the key into **API keys**.

Keys are stored only in the extension's own storage and sent only to that provider. Content scripts on the sites you visit never see them.

If the decision model fails (for example, Ollama isn't running), the general model handles the rule check instead. If embeddings fail, search falls back to keywords.

## Known limits
- Ghostify isn't published to the Chrome Web Store or Firefox Add-ons. Install it from a release zip or a local build.
- Decision models get one yes/no (`noul`) System One question per rule. Ghostify reads the documented `{ "noul": <probability> }` answer and a few lenient variants (see `src/ai/decision.ts`). It treats anything else as "no match" and logs it.
- **Load full content** shows what the page sends to Ghostify, using your cookies for that site. Pages built entirely in the browser by scripts may have little readable text. In that case, open the original.
- **Deep Veil** puts one flat colour behind a veiled post, so it can look slightly different from a page with a gradient or picture there. **Media Veil** misses pictures that a site sets as a background in its stylesheet. Both need **Post blur** above 0.
- Pausing a job that is already running stops its request, and **Resume** starts it again from the beginning. Rule checks and searches can't be paused, because a page is waiting for them, so pausing them stops them.
- **The version 10 upgrade** (**Settings → General → Upgrades**) can't convert a post that was saved without a link until its site shows it again. It is recognised by the start of its new id, so it stays hidden. With 10,000 posts the upgrade takes some seconds.
- Data isn't synced between browsers. To move your sites, use export and import in **Settings → Sites**; to move everything, download a snapshot in **Settings → General** and restore it from the file.
- In-browser models are small: summaries are plainer than those from larger models, and the smallest chat models sometimes leave out tags. They run on one CPU thread, because extension pages aren't cross-origin isolated. The extension includes ONNX Runtime's WebAssembly (about 27 MB).
