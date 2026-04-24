# 🎤 VoiceScribe - Multilingual Speech to Text Application

<div align="center">

![VoiceScribe Banner](https://img.shields.io/badge/VoiceScribe-v1.3.0-e94560?style=for-the-badge)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.18.2-000000?style=flat-square&logo=express)
![AssemblyAI](https://img.shields.io/badge/AssemblyAI-API-8A2BE2?style=flat-square)

**Real-time speech recognition and audio file transcription in 20+ languages**

[Features](#-features) • [Demo](#-demo) • [Installation](#-installation) • [Usage](#-usage) • [Tech Stack](#-tech-stack) • [API](#-api-endpoints)

</div>

---

## 📖 About The Project

VoiceScribe is a full-stack multilingual speech-to-text application that allows users to convert speech into text in real-time. It supports two modes of operation:

1. **Live Microphone Transcription** - Speak into your microphone and see your words appear instantly on screen
2. **Audio File Transcription** - Upload audio files (MP3, WAV, M4A, FLAC) and get accurate text transcription

The application supports **20+ languages** including Hindi, Marathi, Korean, Japanese, Chinese, Arabic, and many more.

---

## ✨ Features

### 🎙️ Live Microphone
- Real-time speech-to-text conversion
- Instant word display with interim results
- Continuous listening with auto-restart
- Visual audio wave animations
- Pulse effects during recording

### 📁 Audio File Upload
- Upload audio files up to 50MB
- Supports MP3, WAV, FLAC, M4A, AAC, OGG, WebM
- Upload progress bar with percentage
- High-accuracy transcription via AssemblyAI
- Automatic language detection or manual selection

### 🌍 Multi-Language Support (20+ Languages)

| Language | Code | Native Script |
|----------|------|---------------|
| English (US) | `en-US` | English |
| English (UK) | `en-GB` | English |
| Hindi | `hi-IN` | हिन्दी |
| Marathi | `mr-IN` | मराठी |
| Korean | `ko-KR` | 한국어 |
| Japanese | `ja-JP` | 日本語 |
| Chinese (Simplified) | `zh-CN` | 中文 |
| Chinese (Traditional) | `zh-TW` | 中文 |
| Spanish | `es-ES` | Español |
| French | `fr-FR` | Français |
| German | `de-DE` | Deutsch |
| Arabic | `ar-SA` | العربية |
| Russian | `ru-RU` | Русский |
| Portuguese | `pt-BR` | Português |
| Italian | `it-IT` | Italiano |
| Thai | `th-TH` | ไทย |
| Vietnamese | `vi-VN` | Tiếng Việt |
| Turkish | `tr-TR` | Türkçe |
| Dutch | `nl-NL` | Nederlands |
| Polish | `pl-PL` | Polski |

### 🎨 UI/UX
- Dark theme with modern glassmorphism design
- Fully responsive for all devices (mobile, tablet, desktop)
- Smooth animations and transitions
- Mode toggle between microphone and file upload
- Language selector with flags and native names
- Progress indicators and status badges
- Accessible and touch-friendly

---

## 🏗️ Project Structure
voice_transcription/
├── backend/                    # This is my Node.js server
│   ├── node_modules/
│   ├── uploads/
│   ├── .env
│   ├── package-lock.json
│   ├── package.json
│   └── server.js
├── frontend/                   # This is my React app
│   ├── node_modules/
│   ├── public/
│   ├── src/
│   │   ├── VoiceTranscription.jsx
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   └── .gitignore
└── README.md


---

## 🚀 Installation

### Prerequisites

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **AssemblyAI API Key** (free) - [Get it here](https://www.assemblyai.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/rajsingh18/voice-scribe.git
cd voice_transcription

 2. BACKEND SETUP
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file and add your AssemblyAI API key
echo "ASSEMBLYAI_API_KEY=your_api_key_here" > .env
echo "PORT=5000" >> .env
echo "NODE_ENV=development" >> .env
echo "ALLOWED_ORIGINS=http://localhost:3000" >> .env
echo "MAX_FILE_SIZE=52428800" >> .env

# Start the backend server
node server.js

The backend will start on http://localhost:5000

3. FRONTEND SETUP 
 # Open a new terminal and navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the React development server
npm start

The frontend will start on http://localhost:3000
