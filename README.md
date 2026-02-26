# 🎬 3D Video Creation Pipeline

**Fully automated, end-to-end pipeline** that generates 3D-style short videos similar to [Zack D. Films](https://www.youtube.com/@zackdfilms). Zero manual intervention — from idea to final video.

![Pipeline](https://img.shields.io/badge/Pipeline-Automated-brightgreen) ![Cost](https://img.shields.io/badge/Cost-100%25%20Free-blue) ![Style](https://img.shields.io/badge/Style-3D%20CGI-purple)

---

## 🏗️ Architecture

```
┌─────────────┐    ┌──────────────┐    ┌───────────────────┐
│  💡 Idea     │───▶│  📝 Script    │───▶│  🎨 Image Prompts  │
│  Generator   │    │  Writer       │    │  Generator         │
│  (Groq LLM)  │    │  (Groq LLM)   │    │  (Groq LLM)        │
└─────────────┘    └──────────────┘    └─────────┬─────────┘
                                                  │
                    ┌──────────────┐    ┌─────────▼─────────┐
                    │  🎙️ Narration │    │  🖼️ Image Gen      │
                    │  (Edge TTS)   │    │  (Pollinations.ai) │
                    └───────┬──────┘    └─────────┬─────────┘
                            │                     │
                    ┌───────▼─────────────────────▼─────────┐
                    │          🎬 Video Assembler            │
                    │  FFmpeg: Ken Burns + Subtitles + Music  │
                    └───────────────────┬───────────────────┘
                                        │
                                ┌───────▼───────┐
                                │  📹 Final MP4  │
                                │  (1080×1920)   │
                                └───────────────┘
```

## ⚡ Tech Stack (100% Free)

| Component | Tool | Cost |
|-----------|------|------|
| Content AI | [Ollama](https://ollama.com) (Local) / [Pollinations.ai](https://pollinations.ai) | Free, no key |
| Image Gen | [Pollinations.ai](https://pollinations.ai) | Free, no key |
| Voice | [Edge TTS](https://github.com/rany2/edge-tts) (Microsoft) | Free, no key |
| Video | [FFmpeg](https://ffmpeg.org) | Open source |

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- **FFmpeg** installed and in PATH
- **Ollama** (Recommended for local LLM) — `ollama pull qwen2.5-coder:7b`
- **Python 3** + `edge-tts` package

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the Web UI
node server.js
```
Visit `http://localhost:3000` to generate videos!

## 🚀 Cloud Deployment (Recommended)

The most stable way to deploy this is using **Docker** on platforms like **Railway** or **Render**.

### Railway.app Deployment:
1. Connect your GitHub Repo to Railway.
2. Railway will automatically detect the `Dockerfile`.
3. It will install Node, FFmpeg, Python, and Edge-TTS for you.
4. Your video genie will be live at a public URL!

### Manual Docker:
```bash
docker build -t video-genie .
docker run -p 3000:3000 video-genie
```

### Output

```
output/
├── images/          # Generated 3D CGI scene images
├── audio/           # Narration audio clips
├── final_video.mp4  # The finished video!
└── pipeline_metadata.json  # Full generation metadata
```

## 🎨 Style: Zack D. Films

The pipeline generates content matching this aesthetic:

- **Visual**: 3D CGI renders, Unreal Engine 5 quality, semi-realistic
- **Lighting**: Dramatic volumetric lighting, cinematic color grading
- **Camera**: Close-ups, dramatic angles, shallow depth of field
- **Content**: "Did you know?" curiosity-driven educational shorts
- **Format**: 9:16 vertical, 20-30 seconds

## 📁 Project Structure

```
├── src/
│   ├── pipeline.js              # Main orchestrator
│   ├── config.js                # Configuration
│   └── modules/
│       ├── ideaGenerator.js     # AI idea brainstorming
│       ├── scriptWriter.js      # Scene-by-scene scripting
│       ├── imagePromptGenerator.js  # 3D CGI prompt crafting
│       ├── imageGenerator.js    # Pollinations.ai integration
│       ├── narrationGenerator.js    # Edge TTS voice generation
│       └── videoAssembler.js    # FFmpeg video assembly
├── n8n-workflow.json            # n8n workflow (importable)
├── package.json
└── .env.example
```

## 🔄 n8n Workflow

Import `n8n-workflow.json` into n8n for a visual workflow version:

1. Open n8n → Workflows → Import
2. Configure Groq API credentials
3. Click "Execute Workflow"

## 📝 License

MIT — Use freely, create amazing content!
