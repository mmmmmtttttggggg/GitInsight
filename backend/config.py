from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SUPABASE_URL:         str
    SUPABASE_SERVICE_KEY: str
    GITHUB_PAT:           str
    FRONTEND_URL:         str = "http://localhost:3000"

    # LLM — local Ollama
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL:    str = "qwen2.5-coder:7b"

    # LLM — Groq cloud
    GROQ_API_KEY:    str = ""
    GROQ_MODEL:      str = "llama-3.3-70b-versatile"
    GROQ_BASE_URL:   str = "https://api.groq.com/openai/v1"

    # LLM - Google AI Studio (Gemini)
    GEMINI_API_KEY:  str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()