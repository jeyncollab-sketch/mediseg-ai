import boto3
from botocore.exceptions import ClientError
from app.config import get_settings
import structlog

settings = get_settings()
logger = structlog.get_logger()

USE_LOCAL = not bool(settings.aws_access_key_id)


def get_s3_client():
    if USE_LOCAL:
        return None
    return boto3.client(
        "s3",
        aws_access_key_id=settings.aws_access_key_id,
        aws_secret_access_key=settings.aws_secret_access_key,
        region_name=settings.aws_region,
    )


async def upload_file_to_s3(file_data: bytes, s3_key: str, content_type: str = "application/octet-stream") -> bool:
    if USE_LOCAL:
        import os
        local_path = f"./local_storage/{s3_key}"
        os.makedirs(os.path.dirname(local_path), exist_ok=True)
        with open(local_path, "wb") as f:
            f.write(file_data)
        return True
    try:
        client = get_s3_client()
        client.put_object(
            Bucket=settings.s3_bucket_name,
            Key=s3_key,
            Body=file_data,
            ContentType=content_type,
            ServerSideEncryption="AES256",
        )
        return True
    except ClientError as e:
        logger.error("s3_upload_failed", error=str(e), key=s3_key)
        return False


async def download_file_from_s3(s3_key: str) -> bytes:
    if USE_LOCAL:
        local_path = f"./local_storage/{s3_key}"
        with open(local_path, "rb") as f:
            return f.read()
    client = get_s3_client()
    response = client.get_object(Bucket=settings.s3_bucket_name, Key=s3_key)
    return response["Body"].read()


def generate_presigned_url(s3_key: str, expiry: int = 900) -> str:
    if USE_LOCAL:
        return f"/api/v1/files/{s3_key}"
    try:
        client = get_s3_client()
        url = client.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.s3_bucket_name, "Key": s3_key},
            ExpiresIn=expiry,
        )
        return url
    except ClientError:
        return ""


async def delete_s3_file(s3_key: str) -> bool:
    if USE_LOCAL:
        import os
        local_path = f"./local_storage/{s3_key}"
        if os.path.exists(local_path):
            os.remove(local_path)
        return True
    try:
        client = get_s3_client()
        client.delete_object(Bucket=settings.s3_bucket_name, Key=s3_key)
        return True
    except ClientError:
        return False
