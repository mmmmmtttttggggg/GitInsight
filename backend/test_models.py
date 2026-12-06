import asyncio
import httpx
from openai import AsyncOpenAI
import os
from dotenv import load_dotenv

load_dotenv()

async def test_ollama():
    try:
        async with httpx.AsyncClient() as client:
            r = await client.get("http://localhost:11434/api/tags")
            print("Ollama Status:", r.status_code)
    except Exception as e:
        print("Ollama Error:", e)

async def test_groq():
    key = os.getenv("GROQ_API_KEY")
    if not key:
        print("No GROQ_API_KEY")
        return
    client = AsyncOpenAI(api_key=key, base_url="https://api.groq.com/openai/v1")
    try:
        completion = await client.chat.completions.create(
            model="lama3-8b-8192",  # intentional typo maybe? "llama3-8b-8192"
            messages=[{"role": "user", "content": "hi"}]
        )
        print("Groq Success!")
    except Exception as e:
        print("Groq Error:", e)

asyncio.run(test_ollama())
asyncio.run(test_groq())
