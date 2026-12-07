from dataclasses import dataclass
import os


@dataclass
class Settings:
    # Supabase
    SVX_SUPABASE_URL: str
    SVX_SERVICE_ROLE_KEY: str

    # Ollama
    OLLAMA_BASE_URL: str
    OLLAMA_MODEL: str

    # Worker
    MAX_JOBS_PER_RUN: int = 1


def load_settings() -> Settings:
    return Settings(
        SVX_SUPABASE_URL=os.getenv("SVX_SUPABASE_URL"),
        SVX_SERVICE_ROLE_KEY=os.getenv("SVX_SERVICE_ROLE_KEY"),
        OLLAMA_BASE_URL=os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434"),
        OLLAMA_MODEL=os.getenv("OLLAMA_MODEL", "gemma3:4b"),
        MAX_JOBS_PER_RUN=int(os.getenv("SVX_MAX_JOBS_PER_RUN", "1")),
    )


settings = load_settings()