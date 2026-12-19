# Urmila Sri Chakra Goud Translator(Code Alpha task-1 Language Translation Tool)

A web-based language translation tool powered by **Python Flask** and the **Google Gemini API (`gemini-3.5-flash-lite`)**. It features a high-contrast light/dark interface, automatic language detection, voice input/output, and session-based translation history while keeping your API key securely stored on the backend.

## Features

- **AI-Powered Translation:** Uses `gemini-3.5-flash-lite` via the official `google-genai` SDK with structured JSON output for accurate, context-aware translations.
- **Auto Language Detection:** Automatically identifies the source language and displays a detected-language badge.
- **Monochromatic UI:** Clean black, white, and neutral zinc-gray design with smooth **Light / Dark Mode** toggling (persisted in `localStorage`).
- **Quick-Select Language Pills:** One-click switching for frequent languages alongside full dropdown menus covering 23+ languages (including Telugu, Hindi, Gujarati, Tamil, Marathi, Bengali, Urdu, Spanish, French, German, Japanese, and more).
- **Usability Tools:**
  - **Speech-to-Text (STT):** Dictate source text using the Web Speech API with a live pulsing microphone indicator.
  - **Text-to-Speech (TTS):** Listen to both source and translated text via `speechSynthesis`.
  - **Copy to Clipboard:** One-click copy with visual confirmation.
  - **Swap Languages:** Animated language and text swap button.
  - **Keyboard Shortcut:** Press `Ctrl + Enter` (or `Cmd + Enter`) to translate instantly.
  - **Live Character Counter:** Real-time progress bar up to 5,000 characters.
- **Slide-Over History Drawer:** View, search, and restore previous translations from the current session.
- **Secure Backend Key Handling:** Stores your `GEMINI_API_KEY` in a `.env` file on the server so it is never exposed in browser JavaScript.

## Tech Stack

- **Backend:** Python, Flask, `python-dotenv`, `google-genai`
- **Frontend:** HTML5, Tailwind CSS (CDN), Vanilla JavaScript, Lucide Icons
- **AI Model:** Google Gemini (`gemini-3.5-flash-lite`)

## Project Structure

```text
urmila-sri-chakra-goud-translator/
├── app.py
├── .env
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── script.js
