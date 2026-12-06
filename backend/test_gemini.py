import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types


def run():
    env_path = Path(__file__).resolve().parent / ".env"
    load_dotenv(env_path)

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Add it to backend/.env."
        )

    client = genai.Client(api_key=api_key)
    config = types.GenerateContentConfig(
        system_instruction="You are a helpful assistant.",
        temperature=0.1,
        response_mime_type="application/json"
    )
    res = client.models.generate_content(model="gemini-2.5-flash", contents="Tell me a joke in JSON", config=config)
    print(res.text)

if __name__ == "__main__":
    run()
