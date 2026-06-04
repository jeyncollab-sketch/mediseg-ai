from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List


class Settings(BaseSettings):
    app_env: str = "development"
    app_secret_key: str = "dev-secret-key-change-in-production"
    app_allowed_origins: List[str] = ["http://localhost:3000"]

    database_url: str = "postgresql://mediseg:mediseg_pass@localhost:5432/mediseg_db"
    redis_url: str = "redis://localhost:6379/0"

    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_region: str = "us-east-1"
    s3_bucket_name: str = "mediseg-scans"

    jwt_secret_key: str = "dev-jwt-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60
    jwt_refresh_token_expire_days: int = 30

    ai_model_path: str = "./ai/weights/unet_segmentation.pth"
    ai_device: str = "cpu"
    ai_confidence_threshold: float = 0.5
    max_upload_size_mb: int = 100

    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""

    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()
