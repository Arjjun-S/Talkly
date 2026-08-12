# AI English Video Call Tutor (Phase 1 MVP)

> A modern, friendly 2D animated SVG AI English tutor video call application. Practice spoken English in natural real-time video-call conversations with automatic speech-to-text, LLM conversational intelligence, browser text-to-speech, and animated lip-sync.

---

## 🌟 Overview

The **AI English Tutor** provides an immersive, one-on-one video call experience with an AI tutor named **Alex**. Unlike generic chatbot interfaces, the application prioritizes spoken conversation, real-time voice feedback, and visual avatar lip-syncing.

### Complete Voice Loop
```text
[User Speaks Mic] ──► [Deepgram STT Backend] ──► [OpenRouter LLM Backend] ──► [Browser TTS] ──► [Animated SVG Avatar]
```

---

## 🏗️ Architecture

```text
                                  React Frontend (Vite)
                                           │
          ┌────────────────────────────────┼────────────────────────────────┐
          │                                │                                │
     SVG Avatar                       Microphone                       Conversation
 (Mouth, Eyes, Eyebrows)                   │                          (State Machine)
          │                                │                                │
          │                                ▼                                │
          │                         Audio Recorder                          │
          │                                │                                │
          │                                ▼                                │
          │                           Backend API                           │
          │                       (Express TypeScript)                      │
          │                                │                                │
          │                           Deepgram STT                          │
          │                                │                                │
          │                                ▼                                │
          │                         Final Transcript                        │
          │                                │                                │
          │                                ▼                                │
          │                          OpenRouter LLM                         │
          │                                │                                │
          │                                ▼                                │
          │                          Tutor Response                         │
          │                                │                                │
          │                                ▼                                │
          │                      Browser Web Speech API                     │
          │                                │                                │
          └────────────────────────────────┴────────────────────────────────┘
                                           │
                                     Speaking Avatar
```

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React
- **Avatar**: 2D Layered SVG, CSS Keyframes, Framer Motion
- **Speech-to-Text (STT)**: Deepgram Nova-2 (Server-side API integration)
- **Conversational Intelligence (LLM)**: OpenRouter API (`anthropic/claude-3.5-haiku` or configurable model)
- **Text-to-Speech (TTS)**: Web Speech API (`window.speechSynthesis`, `SpeechSynthesisUtterance`) with provider abstraction for ElevenLabs in Phase 2
- **Backend Server**: Node.js, Express, TypeScript, Multer, `@deepgram/sdk`

---

## 📋 Requirements

- **Node.js**: `v18.x` or `v20.x` or higher
- **npm**: `v9.x` or higher
- **Modern Browser**: Google Chrome, Brave, Safari, Edge, or Firefox (with Web Speech API and Microphone permissions enabled)
- **API Keys**:
  - [Deepgram API Key](https://console.deepgram.com/)
  - [OpenRouter API Key](https://openrouter.ai/keys)

---

## 🚀 Quick Start & Installation

### 1. Clone the repository & Install dependencies

```bash
# Clone the repository
git clone https://github.com/Arjjun-S/Talkly.git
cd Talkly

# Install root, client, and server dependencies
npm run install:all
```

Alternatively, install manually in each folder:
```bash
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and fill in your API keys:

```env
DEEPGRAM_API_KEY=your_actual_deepgram_api_key
OPENROUTER_API_KEY=your_actual_openrouter_api_key
OPENROUTER_MODEL=anthropic/claude-3.5-haiku
PORT=5001
```

> **Security Note**: `OPENROUTER_API_KEY` and `DEEPGRAM_API_KEY` are strictly kept on the Express backend server and are **never** exposed to the browser/client.

---

## 💻 Running the Application

Run both frontend client and backend server concurrently using a single command:

```bash
npm run dev
```

Or run them in separate terminals:

```bash
# Terminal 1: Backend Server (http://localhost:5001)
npm run dev:server

# Terminal 2: Frontend Client (http://localhost:3000)
npm run dev:client
```

Open your browser and navigate to **`http://localhost:3000`**.

---

## 📁 Project Structure

```text
Talkly/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Avatar/
│   │   │   │   ├── TutorAvatar.tsx       # Main 2D SVG Avatar component
│   │   │   │   ├── AvatarEyes.tsx        # Eye blinking and sclera states
│   │   │   │   ├── AvatarMouth.tsx       # Neutral, open, speaking lip-sync states
│   │   │   │   ├── AvatarEyebrows.tsx    # Question & thoughtful eyebrows
│   │   │   │   └── avatar.css            # Head motion & keyframe CSS
│   │   │   ├── Conversation/
│   │   │   │   ├── ConversationPanel.tsx # Active tutor prompt card & drawer
│   │   │   │   ├── ConversationMessage.tsx # Tutor vs User speech bubbles
│   │   │   │   ├── Transcript.tsx        # Real-time & turn transcript list
│   │   │   │   └── ConversationReview.tsx# Post-call completion summary
│   │   │   ├── Controls/
│   │   │   │   ├── RecordButton.tsx      # Microphone toggle button
│   │   │   │   ├── EndConversationButton.tsx # End call button
│   │   │   │   └── ConversationTimer.tsx # Call duration timer (00:00)
│   │   │   └── UI/
│   │   │       ├── StatusIndicator.tsx   # Live call status badge (Online, Speaking...)
│   │   │       └── LoadingState.tsx      # Thinking state indicator
│   │   ├── hooks/
│   │   │   ├── useAudioRecorder.ts       # MediaRecorder & mic permission hook
│   │   │   ├── useSpeechToText.ts        # Deepgram STT dispatch hook
│   │   │   ├── useTutorConversation.ts   # Central conversation state machine
│   │   │   ├── useBrowserTTS.ts          # Speech synthesis lifecycle hook
│   │   │   └── useAvatarAnimation.ts     # Lip-sync & blinking loop controller
│   │   ├── services/
│   │   │   ├── api.ts                    # Backend API client
│   │   │   ├── audio.ts                  # Audio format & permission helpers
│   │   │   └── tts.ts                    # TTSProvider abstraction & BrowserTTSProvider
│   │   ├── types/
│   │   │   ├── conversation.ts           # Turn & response interfaces
│   │   │   ├── avatar.ts                 # Animation state types
│   │   │   └── api.ts                    # API request payloads
│   │   ├── data/
│   │   │   └── tutorConfig.ts            # Voice settings & initial greeting
│   │   ├── App.tsx                       # Main video-call layout
│   │   ├── main.tsx                      # Vite React root entry
│   │   └── index.css                     # Tailwind CSS & global styles
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── tutor.routes.ts           # /api/tutor/respond
│   │   │   ├── speech.routes.ts          # /api/speech/transcribe
│   │   │   └── health.routes.ts          # /api/health
│   │   ├── controllers/
│   │   │   ├── tutor.controller.ts
│   │   │   └── speech.controller.ts
│   │   ├── services/
│   │   │   ├── openrouter.service.ts     # OpenRouter LLM service with JSON parsing
│   │   │   └── deepgram.service.ts       # Deepgram STT SDK integration
│   │   ├── prompts/
│   │   │   └── tutor.prompt.ts           # A2 level conversational tutor prompt
│   │   ├── types/
│   │   │   └── tutor.types.ts
│   │   └── server.ts                     # Express server entry point
│   ├── tsconfig.json
│   └── package.json
│
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 🔮 Phase 2 Architecture Roadmap

The codebase is engineered modularly so Phase 2 features can be attached without refactoring core conversation components:

1. **ElevenLabs / Custom Neural TTS**: Implement `ElevenLabsTTSProvider` satisfying the existing `TTSProvider` interface in `client/src/services/tts.ts`.
2. **Grammar & Pronunciation Feedback**: Render the `corrections` array returned by OpenRouter in the `ConversationReview.tsx` component.
3. **User Profiles, CEFR Level (A1-C2), XP & Streaks**: Connect a PostgreSQL/Supabase database using the existing `turn.id` and conversation history data structures.