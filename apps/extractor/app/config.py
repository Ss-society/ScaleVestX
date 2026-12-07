from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    svx_supabase_url: str
    svx_service_role_key: str
    svx_storage_bucket: str = "startup-docs"

    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str

    svx_max_jobs_per_run: int = 3
    svx_max_text_chars: int = 24000
    svx_debug: bool = True


settings = Settings()