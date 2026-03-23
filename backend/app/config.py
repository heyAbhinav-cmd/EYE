from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    app_env: str = "development"
    app_port: int = 8000
    cors_origins: List[str] = ["http://localhost:5173"]

    database_url: str = "postgresql+asyncpg://eye_user:eye_password@localhost:5432/eye_db"

    redis_url: str = "redis://localhost:6379/0"

    jwt_secret_key: str = "change-this-to-a-long-random-secret-key-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    mfa_issuer: str = "EYE Security Operations Platform"
    mfa_encryption_key: str = "change-this-to-a-32-byte-fernet-key"

    mock_mode_default: bool = True

    ollama_endpoint: str = "http://localhost:11434/api/generate"
    openai_api_key: str = ""
    anthropic_api_key: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
