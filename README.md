# MediSeg AI

Medical image segmentation SaaS platform. Doctors upload scans, AI segments tumors and organs in under 2 minutes, clinical report generated automatically.

## Quick Start (Docker)

1. Clone the repo
2. Copy .env files: `cp backend/.env.example backend/.env`
3. Run: `docker-compose up -d`
4. Open: http://localhost:3000
5. Register with any email to create your clinic account
6. Upload a test scan (any PNG/JPEG will work in DEMO mode)

## Development Setup

**Backend:**
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your settings
uvicorn app.main:app --reload
```

**Celery worker (separate terminal):**
```bash
cd backend
celery -A app.tasks.process_scan worker -Q segmentation -c 1 --loglevel=info
```

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

**Database migrations:**
```bash
cd backend
alembic revision --autogenerate -m "initial"
alembic upgrade head
```

## AI Model

The system runs in **DEMO MODE** by default (no trained weights needed).  
Demo mode generates realistic synthetic segmentation results for full end-to-end testing.

To use real weights:
- Download pre-trained weights (link TBD)
- Place in: `backend/ai/weights/unet_segmentation.pth`
- Set `AI_DEVICE=cuda` in `.env` if GPU is available

## Architecture

```
Frontend (Next.js 14) ──→ FastAPI (Python) ──→ PostgreSQL
                                  │
                                Redis ──→ Celery Worker ──→ AI Model (UNet + EfficientNet-B4)
                                                         └──→ Local Storage / AWS S3
```

## API Documentation

After starting the backend, visit:
- Swagger UI: http://localhost:8000/api/docs
- ReDoc: http://localhost:8000/api/redoc

## Subscription Tiers

| Feature             | Standard ($500/mo) | Professional ($1,500/mo) | Enterprise (Custom) |
|---------------------|-------------------|--------------------------|---------------------|
| Scans/month         | 100               | 500                      | Unlimited           |
| Tumour types        | Brain, Lung        | All types                | All types           |
| Support             | Email              | Priority + Training      | Dedicated manager   |
| API access          | ✗                  | ✗                        | ✓                   |
| PACS integration    | ✗                  | ✓                        | ✓                   |

## Running Tests

```bash
cd backend
pip install pytest pytest-asyncio httpx aiosqlite
pytest tests/ -v
```

## Security Features

- JWT access tokens (60-min) + refresh tokens (30-day)
- Token blacklist in Redis on logout
- Account lockout after 5 failed attempts (15-min lockout)
- bcrypt password hashing (cost factor 12)
- Role-based access control (admin, radiologist, clinician, billing)
- Clinic-level data isolation — all queries scoped to `clinic_id`
- HIPAA audit log for every data access
- No real patient PII stored — anonymized IDs only
- S3 files encrypted at rest (SSE-S3); pre-signed URLs only (15-min expiry)
- Rate limiting: 100 req/min unauthenticated

## Compliance

MediSeg AI is designed as a clinical **DECISION SUPPORT** tool only.  
AI results must be reviewed by a qualified radiologist before any clinical use.  
All patient data is anonymized. Audit logs maintained for HIPAA compliance.  
Every generated report includes the mandatory AI disclaimer.
