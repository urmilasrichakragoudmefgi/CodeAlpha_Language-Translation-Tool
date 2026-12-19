import os
import json
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

app = Flask(__name__)

# Initialize Gemini client (automatically reads GEMINI_API_KEY from .env)
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None
MODEL_NAME = "gemini-3.5-flash-lite"


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/translate", methods=["POST"])
def translate():
    if not client:
        return jsonify({"error": "GEMINI_API_KEY is not set in your .env file."}), 500

    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    source_lang = data.get("source", "auto")
    target_lang = data.get("target", "es")
    target_name = data.get("targetName", target_lang)
    source_name = data.get("sourceName", source_lang)

    if not text:
        return jsonify({"error": "Please enter text to translate."}), 400

    source_instruction = (
        f"from {source_name} "
        if source_lang and source_lang != "auto"
        else "by detecting the source language "
    )

    prompt = (
        f"Translate the following text {source_instruction}into {target_name}.\n"
        f"Return ONLY a valid JSON object with two keys:\n"
        f'- "detectedLanguage": the ISO 639-1 language code of the input text (e.g., "en", "es", "fr", "hi", "te")\n'
        f'- "translatedText": the translated text only, with no extra commentary or notes.\n\n'
        f"Text:\n{text}"
    )

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2,
            ),
        )
        result = json.loads(response.text)
        return jsonify(
            {
                "translatedText": result.get("translatedText", ""),
                "detectedLanguage": result.get("detectedLanguage", source_lang),
            }
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)