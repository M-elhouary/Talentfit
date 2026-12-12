from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # Server
    gateway_port: int = Field(default=8003, env="GATEWAY_PORT")
    log_level: str = Field(default="info", env="LOG_LEVEL")

    # Upstream AI service
    ai_service_url: str = Field(default="http://ai-service:8000", env="AI_SERVICE_URL")
    ai_service_timeout: int = Field(default=120, env="AI_SERVICE_TIMEOUT")

    # Auth (shared with Express backend)
    internal_token: str = Field(..., env="INTERNAL_TOKEN")

    # Redis (rate limiting)
    redis_url: str = Field(default="redis://redis:6379/0", env="REDIS_URL")

    # Rate limits
    rate_limit_user_per_min: int = Field(default=20, env="RATE_LIMIT_USER_PER_MIN")
    rate_limit_user_per_hour: int = Field(default=100, env="RATE_LIMIT_USER_PER_HOUR")
    rate_limit_global_per_min: int = Field(default=200, env="RATE_LIMIT_GLOBAL_PER_MIN")
    rate_limit_anon_per_min: int = Field(default=5, env="RATE_LIMIT_ANON_PER_MIN")

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()