from pydantic import Field, PositiveInt
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    gateway_port: int = Field(default=8003, ge=1, le=65535)
    log_level: str = "info"
    log_file: str | None = None
    ai_service_url: str = "http://ai-service:8000"
    ai_service_timeout: PositiveInt = 120
    internal_token: str = Field(repr=False)
    redis_url: str = Field(default="redis://redis:6379/0", repr=False)
    rate_limit_user_per_min: PositiveInt = 20
    rate_limit_user_per_hour: PositiveInt = 100
    rate_limit_global_per_min: PositiveInt = 200
    rate_limit_anon_per_min: PositiveInt = 5


settings = Settings()
