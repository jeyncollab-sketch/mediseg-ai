from fastapi import APIRouter, Depends, HTTPException, Request
from app.middleware.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/billing", tags=["billing"])

PLANS = [
    {
        "id": "standard",
        "name": "Standard",
        "price_monthly": 500,
        "scans_limit": 100,
        "features": ["Brain & Lung segmentation", "Email support", "PDF reports"],
    },
    {
        "id": "professional",
        "name": "Professional",
        "price_monthly": 1500,
        "scans_limit": 500,
        "features": ["All modalities", "PACS integration", "Priority support", "Training"],
    },
    {
        "id": "enterprise",
        "name": "Enterprise",
        "price_monthly": None,
        "scans_limit": -1,
        "features": ["Unlimited scans", "API access", "Dedicated manager", "Custom SLA"],
    },
]


@router.get("/plans")
async def get_plans():
    return {"plans": PLANS}


@router.get("/subscription")
async def get_subscription(current_user: User = Depends(get_current_user)):
    plan = next((p for p in PLANS if p["id"] == current_user.subscription_tier), PLANS[0])
    return {
        "plan": plan,
        "scans_used": current_user.scans_used_this_month,
        "scans_limit": current_user.scans_limit,
    }


@router.post("/checkout")
async def create_checkout(
    body: dict,
    current_user: User = Depends(get_current_user),
):
    from app.config import get_settings
    settings = get_settings()
    if not settings.stripe_secret_key or settings.stripe_secret_key.startswith("sk_test_..."):
        return {"checkout_url": "https://checkout.stripe.com/demo", "message": "Stripe not configured"}
    raise HTTPException(status_code=501, detail="Configure Stripe to enable billing")


@router.post("/portal")
async def billing_portal(current_user: User = Depends(get_current_user)):
    return {"portal_url": "https://billing.stripe.com/demo"}


@router.post("/webhook", status_code=200)
async def stripe_webhook(request: Request):
    # Process Stripe webhook events
    payload = await request.body()
    return {"received": True}


@router.get("/usage")
async def get_usage(current_user: User = Depends(get_current_user)):
    return {
        "scans_used_this_month": current_user.scans_used_this_month,
        "scans_limit": current_user.scans_limit,
        "subscription_tier": current_user.subscription_tier,
    }
