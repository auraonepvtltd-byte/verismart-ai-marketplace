from fastapi import FastAPI, APIRouter, HTTPException, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import random
import re
import asyncio
import hashlib
import resend
from passlib.context import CryptContext
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Resend email configuration
resend.api_key = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# OTP configuration
OTP_EXPIRY_MINUTES = 5
OTP_RATE_LIMIT_SECONDS = 60  # Can resend after 60 seconds

# Platform commission rate
PLATFORM_COMMISSION_RATE = 0.20  # 20%
AFFILIATE_COMMISSION_RATE = 0.10  # 10% of sale (half of platform commission)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ==================== HELPER FUNCTIONS ====================

def generate_affiliate_code() -> str:
    """Generate a unique 8-character affiliate code"""
    import string
    chars = string.ascii_uppercase + string.digits
    return ''.join(random.choice(chars) for _ in range(8))

def generate_otp() -> str:
    """Generate a secure 6-digit OTP"""
    return ''.join([str(random.randint(0, 9)) for _ in range(6)])

def hash_otp(otp: str) -> str:
    """Hash OTP for secure storage"""
    return hashlib.sha256(otp.encode()).hexdigest()

def verify_otp_hash(otp: str, otp_hash: str) -> bool:
    """Verify OTP against hash"""
    return hash_otp(otp) == otp_hash

def get_otp_email_template(otp: str, user_email: str) -> str:
    """Generate professional OTP email HTML"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; background-color: #f8fafc;">
        <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f8fafc;">
            <tr>
                <td style="padding: 40px 20px;">
                    <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                        <!-- Header -->
                        <tr>
                            <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #e2e8f0;">
                                <div style="display: inline-block; padding: 12px 16px; background-color: #4F46E5; border-radius: 12px; margin-bottom: 20px;">
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M2 17L12 22L22 17" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M2 12L12 17L22 12" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                </div>
                                <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #0f172a; letter-spacing: -0.02em;">AI App Market</h1>
                            </td>
                        </tr>
                        
                        <!-- Content -->
                        <tr>
                            <td style="padding: 40px;">
                                <h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 600; color: #0f172a;">Verify Your Email</h2>
                                <p style="margin: 0 0 24px; font-size: 16px; line-height: 1.6; color: #475569;">
                                    Thank you for signing up! Please use the verification code below to complete your registration:
                                </p>
                                
                                <!-- OTP Box -->
                                <table role="presentation" style="width: 100%; margin: 32px 0;">
                                    <tr>
                                        <td style="text-align: center;">
                                            <div style="display: inline-block; padding: 24px 48px; background: linear-gradient(135deg, #4F46E5 0%, #6366F1 100%); border-radius: 12px; box-shadow: 0 8px 16px rgba(79, 70, 229, 0.2);">
                                                <p style="margin: 0; font-size: 14px; color: #E0E7FF; font-weight: 500; letter-spacing: 0.05em; text-transform: uppercase;">Your verification code</p>
                                                <p style="margin: 12px 0 0; font-size: 40px; font-weight: 700; color: #ffffff; letter-spacing: 8px; font-family: 'Courier New', monospace;">{otp}</p>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                                
                                <p style="margin: 24px 0 16px; font-size: 15px; line-height: 1.6; color: #475569;">
                                    This code will expire in <strong style="color: #0f172a;">5 minutes</strong>. If you didn't request this code, please ignore this email.
                                </p>
                                
                                <!-- Info Box -->
                                <div style="margin: 24px 0; padding: 16px; background-color: #F1F5F9; border-left: 4px solid #4F46E5; border-radius: 8px;">
                                    <p style="margin: 0; font-size: 14px; color: #475569;">
                                        <strong style="color: #0f172a;">Security Tip:</strong> Never share this code with anyone. Our team will never ask for your verification code.
                                    </p>
                                </div>
                            </td>
                        </tr>
                        
                        <!-- Footer -->
                        <tr>
                            <td style="padding: 30px 40px; text-align: center; border-top: 1px solid #e2e8f0; background-color: #f8fafc; border-radius: 0 0 16px 16px;">
                                <p style="margin: 0 0 8px; font-size: 14px; color: #64748b;">
                                    This email was sent to <strong style="color: #475569;">{user_email}</strong>
                                </p>
                                <p style="margin: 0; font-size: 13px; color: #94a3b8;">
                                    © 2026 AI App Market. All rights reserved.
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """

async def send_otp_email(email: str, otp: str) -> bool:
    """Send OTP via Resend (async + non-blocking)"""
    params = {
        "from": SENDER_EMAIL,
        "to": [email],
        "subject": "Your AI App Market Verification Code",
        "html": get_otp_email_template(otp, email)
    }
    
    try:
        # Run sync SDK in thread to keep FastAPI non-blocking
        response = await asyncio.to_thread(resend.Emails.send, params)
        logging.info(f"[RESEND] OTP email sent to {email}, ID: {response.get('id')}")
        return True
    except Exception as e:
        logging.error(f"[RESEND] Failed to send OTP to {email}: {str(e)}")
        return False

async def get_commission_rate(app_id: str, affiliate_code: Optional[str]) -> tuple[float, str]:
    """
    Get commission rate with priority hierarchy:
    1. App-specific commission (highest priority)
    2. Affiliate-specific commission
    3. Global default commission (fallback)
    
    Returns: (commission_rate, source)
    """
    # Check app-specific commission
    if app_id:
        app = await db.ai_apps.find_one({"id": app_id}, {"_id": 0})
        if app and app.get('custom_commission_rate') is not None:
            return app['custom_commission_rate'], "app_specific"
    
    # Check affiliate-specific commission
    if affiliate_code:
        affiliate = await db.users.find_one(
            {"affiliate_code": affiliate_code, "is_affiliate": True}, 
            {"_id": 0}
        )
        if affiliate and affiliate.get('custom_affiliate_commission') is not None:
            return affiliate['custom_affiliate_commission'], "affiliate_specific"
    
    # Fallback to global default
    settings = await db.global_settings.find_one({"id": "global_settings"}, {"_id": 0})
    if settings:
        return settings.get('default_affiliate_commission', 0.10), "global_default"
    
    return 0.10, "global_default"  # Hardcoded fallback

# ==================== MODELS ====================

class UserSignup(BaseModel):
    email: EmailStr
    password: str
    role: str  # "buyer" or "seller"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    password_hash: str
    role: str
    is_verified: bool = False
    is_affiliate: bool = False
    affiliate_code: Optional[str] = None
    affiliate_balance: float = 0.0
    affiliate_joined_date: Optional[datetime] = None
    custom_affiliate_commission: Optional[float] = None  # Override commission for this affiliate
    is_blocked: bool = False
    is_suspended: bool = False
    account_created_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserResponse(BaseModel):
    id: str
    email: str
    role: str
    is_verified: bool
    is_affiliate: bool
    affiliate_code: Optional[str]
    affiliate_balance: float
    affiliate_joined_date: Optional[datetime]
    custom_affiliate_commission: Optional[float]
    is_blocked: bool
    is_suspended: bool
    account_created_date: datetime

class AIAppCreate(BaseModel):
    name: str
    category: str
    description: str
    demo_url: Optional[str] = None
    pricing_type: str  # "one-time" or "monthly"
    pricing_amount: float

class AIApp(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    seller_id: str
    seller_is_verified: bool = False
    name: str
    category: str
    description: str
    demo_url: Optional[str] = None
    pricing_type: str
    pricing_amount: float
    trust_score: int = 0
    risk_level: str = "Medium Risk"
    ai_explanation: str = ""
    status: str = "active"  # active, hidden, pending, rejected
    approval_status: str = "approved"  # pending, approved, rejected
    custom_commission_rate: Optional[float] = None  # Override commission for this app
    average_rating: float = 0.0
    review_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AIAppResponse(BaseModel):
    id: str
    seller_id: str
    seller_is_verified: bool
    name: str
    category: str
    description: str
    demo_url: Optional[str] = None
    pricing_type: str
    pricing_amount: float
    trust_score: int
    risk_level: str
    ai_explanation: str
    status: str
    approval_status: str
    custom_commission_rate: Optional[float]
    average_rating: float
    review_count: int
    created_at: datetime

class PurchaseCreate(BaseModel):
    app_id: str
    buyer_id: str
    affiliate_code: Optional[str] = None

class Purchase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    buyer_id: str
    app_id: str
    gross_amount: float
    commission_amount: float
    seller_earnings: float
    affiliate_code: Optional[str] = None
    affiliate_commission: float = 0.0
    platform_commission: float = 0.0
    status: str = "completed"
    purchased_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PurchaseResponse(BaseModel):
    id: str
    buyer_id: str
    app_id: str
    gross_amount: float
    commission_amount: float
    seller_earnings: float
    affiliate_code: Optional[str]
    affiliate_commission: float
    platform_commission: float
    status: str
    purchased_at: datetime

class ReviewCreate(BaseModel):
    app_id: str
    buyer_id: str
    rating: int  # 1-5
    review_text: str

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    app_id: str
    buyer_id: str
    buyer_email: str
    rating: int
    review_text: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReviewResponse(BaseModel):
    id: str
    app_id: str
    buyer_id: str
    buyer_email: str
    rating: int
    review_text: str
    created_at: datetime

class OTPVerify(BaseModel):
    email: EmailStr
    otp: str

class OTPRequest(BaseModel):
    email: EmailStr

class OTPRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    otp_hash: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime
    attempts: int = 0
    verified: bool = False

class EarningsSummary(BaseModel):
    total_sales: int
    total_gross_revenue: float
    total_commission: float
    total_net_earnings: float
    commission_rate: float

class AffiliateClick(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    affiliate_code: str
    visitor_ip: str
    clicked_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    converted: bool = False

class AffiliateStats(BaseModel):
    total_clicks: int
    total_conversions: int
    total_sales: int
    total_commission: float
    pending_balance: float
    conversion_rate: float

class AffiliateClickTrack(BaseModel):
    affiliate_code: str
    visitor_ip: str

class AdminDashboardStats(BaseModel):
    total_users: int
    total_sellers: int
    total_affiliates: int
    total_revenue: float
    platform_revenue: float
    pending_approvals: int
    total_apps: int
    active_apps: int
    total_purchases: int

class SellerActionRequest(BaseModel):
    seller_id: str
    action: str  # block, suspend, activate

class AppActionRequest(BaseModel):
    app_id: str
    action: str  # approve, reject, hide, show
    risk_level: Optional[str] = None

class GlobalSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "global_settings"
    default_affiliate_commission: float = 0.10  # 10% default
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommissionBreakdown(BaseModel):
    product_price: float
    affiliate_commission_percent: float
    affiliate_commission_amount: float
    platform_commission_amount: float
    seller_payout: float
    commission_source: str  # "app_specific", "affiliate_specific", "global_default"

class SetCommissionRequest(BaseModel):
    rate: float  # Commission rate as decimal (0.10 = 10%)

class AffiliateProductInfo(BaseModel):
    app_id: str
    app_name: str
    category: str
    price: float
    commission_rate: float
    commission_amount_per_sale: float
    referral_link: str
    total_clicks: int
    total_sales: int
    total_earned: float

# ==================== TRUST SCORE ENGINE ====================

def calculate_trust_score(app: AIAppCreate, seller_account_age_days: int) -> tuple[int, str]:
    """Calculate trust score based on rule-based logic"""
    score = 0
    
    # Description completeness (+10)
    if len(app.description) > 100:
        score += 10
    
    # Demo provided (+10)
    if app.demo_url:
        score += 10
    
    # Seller account age (+10 if > 30 days)
    if seller_account_age_days > 30:
        score += 10
    
    # No spam keywords (+10)
    spam_keywords = ["free money", "get rich", "instant cash", "miracle", "unlimited"]
    if not any(keyword in app.description.lower() for keyword in spam_keywords):
        score += 10
    
    # Clear pricing (+10)
    if app.pricing_amount > 0 and app.pricing_type in ["one-time", "monthly"]:
        score += 10
    
    # Penalize vague claims (-20)
    vague_claims = ["best", "amazing", "revolutionary", "groundbreaking"]
    if sum(claim in app.description.lower() for claim in vague_claims) > 2:
        score -= 20
    
    # Penalize "guaranteed income" type language (-30)
    guaranteed_income = ["guaranteed income", "guaranteed profit", "guaranteed earnings", "make money fast"]
    if any(phrase in app.description.lower() for phrase in guaranteed_income):
        score -= 30
    
    # Ensure score is between 0-100
    score = max(0, min(100, score))
    
    # Determine risk level
    if score < 30:
        risk_level = "High Risk"
    elif score < 70:
        risk_level = "Medium Risk"
    else:
        risk_level = "Verified Safe"
    
    return score, risk_level

async def generate_ai_explanation(app: AIAppCreate, trust_score: int, risk_level: str) -> str:
    """Generate AI explanation for trust score"""
    try:
        emergent_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=emergent_key,
            session_id=f"trust-explain-{uuid.uuid4()}",
            system_message="You are a trust and security analyst for an AI app marketplace. Provide clear, professional explanations about app trust scores."
        )
        chat.with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze this AI app and explain the trust score to potential buyers:

App Name: {app.name}
Category: {app.category}
Description: {app.description}
Demo URL: {app.demo_url or 'Not provided'}
Pricing: ${app.pricing_amount} ({app.pricing_type})
Trust Score: {trust_score}/100
Risk Level: {risk_level}

Provide a brief explanation (2-3 sentences) covering:
1. Why the score is at this level
2. What buyers should be careful about or what makes it trustworthy

Be professional and factual. No marketing language."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        return response
    except Exception as e:
        logging.error(f"AI explanation generation failed: {e}")
        return f"Trust score: {trust_score}/100. {risk_level}. Manual review recommended."

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/send-otp", response_model=dict)
async def send_otp(otp_request: OTPRequest):
    """Send OTP to email for verification"""
    email = otp_request.email
    
    # Check rate limiting - can only resend after 60 seconds
    recent_otp = await db.otp_records.find_one(
        {
            "email": email,
            "created_at": {"$gte": (datetime.now(timezone.utc) - timedelta(seconds=OTP_RATE_LIMIT_SECONDS)).isoformat()}
        },
        {"_id": 0}
    )
    
    if recent_otp:
        time_left = OTP_RATE_LIMIT_SECONDS - (datetime.now(timezone.utc) - datetime.fromisoformat(recent_otp['created_at'])).seconds
        raise HTTPException(
            status_code=429, 
            detail=f"Please wait {time_left} seconds before requesting another OTP"
        )
    
    # Generate and hash OTP
    otp = generate_otp()
    otp_hash = hash_otp(otp)
    
    # Send email
    email_sent = await send_otp_email(email, otp)
    if not email_sent:
        raise HTTPException(status_code=500, detail="Failed to send OTP email. Please try again.")
    
    # Store OTP record
    otp_record = OTPRecord(
        email=email,
        otp_hash=otp_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRY_MINUTES)
    )
    
    doc = otp_record.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['expires_at'] = doc['expires_at'].isoformat()
    await db.otp_records.insert_one(doc)
    
    return {
        "message": "OTP sent to your email. Please check your inbox.",
        "expires_in_minutes": OTP_EXPIRY_MINUTES
    }

@api_router.post("/auth/signup", response_model=dict)
async def signup(user_data: UserSignup):
    """User signup - creates unverified account"""
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    password_hash = pwd_context.hash(user_data.password)
    
    # Create unverified user
    user = User(
        email=user_data.email,
        password_hash=password_hash,
        role=user_data.role,
        is_verified=False
    )
    
    doc = user.model_dump()
    doc['account_created_date'] = doc['account_created_date'].isoformat()
    if doc.get('affiliate_joined_date'):
        doc['affiliate_joined_date'] = doc['affiliate_joined_date'].isoformat()
    await db.users.insert_one(doc)
    
    # Trigger OTP send
    await send_otp(OTPRequest(email=user_data.email))
    
    return {
        "message": "Account created. OTP sent to your email for verification.",
        "email": user_data.email,
        "user_id": user.id
    }

@api_router.post("/auth/verify-otp", response_model=dict)
async def verify_otp(otp_data: OTPVerify):
    """Verify OTP and mark user as verified"""
    # Get latest OTP record for this email
    otp_record = await db.otp_records.find_one(
        {"email": otp_data.email, "verified": False},
        {"_id": 0},
        sort=[("created_at", -1)]
    )
    
    if not otp_record:
        raise HTTPException(status_code=404, detail="No pending OTP found. Please request a new one.")
    
    # Check expiry
    expires_at = datetime.fromisoformat(otp_record['expires_at'])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one.")
    
    # Check attempts (max 3)
    if otp_record['attempts'] >= 3:
        raise HTTPException(status_code=400, detail="Too many failed attempts. Please request a new OTP.")
    
    # Verify OTP
    if not verify_otp_hash(otp_data.otp, otp_record['otp_hash']):
        # Increment attempts
        await db.otp_records.update_one(
            {"id": otp_record['id']},
            {"$inc": {"attempts": 1}}
        )
        remaining = 3 - (otp_record['attempts'] + 1)
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid OTP. {remaining} attempts remaining."
        )
    
    # Mark OTP as verified
    await db.otp_records.update_one(
        {"id": otp_record['id']},
        {"$set": {"verified": True}}
    )
    
    # Mark user as verified
    await db.users.update_one(
        {"email": otp_data.email},
        {"$set": {"is_verified": True}}
    )
    
    # Get user data
    user_doc = await db.users.find_one({"email": otp_data.email}, {"_id": 0})
    if user_doc:
        user_doc['account_created_date'] = datetime.fromisoformat(user_doc['account_created_date'])
        if user_doc.get('affiliate_joined_date'):
            user_doc['affiliate_joined_date'] = datetime.fromisoformat(user_doc['affiliate_joined_date'])
        user = UserResponse(**user_doc)
        return {
            "message": "Email verified successfully",
            "user": user.model_dump()
        }
    
    raise HTTPException(status_code=404, detail="User not found")

@api_router.post("/auth/login", response_model=dict)
async def login(login_data: UserLogin):
    try:
        user_doc = await db.users.find_one({"email": login_data.email}, {"_id": 0})
        if not user_doc:
            logging.warning(f"[AUTH] Login attempt for non-existent email: {login_data.email}")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        if not pwd_context.verify(login_data.password, user_doc['password_hash']):
            logging.warning(f"[AUTH] Invalid password for email: {login_data.email}")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        # Check if user is verified (skip for admin role for easy testing)
        if user_doc.get('role') != 'admin' and not user_doc.get('is_verified', False):
            logging.warning(f"[AUTH] Unverified email login attempt: {login_data.email}")
            raise HTTPException(
                status_code=403, 
                detail="Email not verified. Please verify your email first."
            )
        
        # Ensure all required fields exist with defaults
        user_doc.setdefault('custom_affiliate_commission', None)
        user_doc.setdefault('is_blocked', False)
        user_doc.setdefault('is_suspended', False)
        user_doc.setdefault('is_affiliate', False)
        user_doc.setdefault('affiliate_code', None)
        user_doc.setdefault('affiliate_balance', 0.0)
        user_doc.setdefault('affiliate_joined_date', None)
        
        user_doc['account_created_date'] = datetime.fromisoformat(user_doc['account_created_date'])
        if user_doc.get('affiliate_joined_date'):
            user_doc['affiliate_joined_date'] = datetime.fromisoformat(user_doc['affiliate_joined_date'])
        
        user = UserResponse(**user_doc)
        logging.info(f"[AUTH] Successful login: {login_data.email} (role: {user_doc.get('role')})")
        return {"message": "Login successful", "user": user.model_dump()}
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"[AUTH] Login error for {login_data.email}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")

# ==================== SELLER ROUTES ====================

@api_router.post("/seller/apps", response_model=AIAppResponse)
async def create_app(app_data: AIAppCreate, seller_id: str):
    # Get seller info
    seller_doc = await db.users.find_one({"id": seller_id}, {"_id": 0})
    if not seller_doc:
        raise HTTPException(status_code=404, detail="Seller not found")
    
    seller_created = datetime.fromisoformat(seller_doc['account_created_date'])
    account_age_days = (datetime.now(timezone.utc) - seller_created).days
    
    # Calculate trust score
    trust_score, risk_level = calculate_trust_score(app_data, account_age_days)
    
    # Generate AI explanation
    ai_explanation = await generate_ai_explanation(app_data, trust_score, risk_level)
    
    # Determine status based on score
    status = "hidden" if trust_score < 30 else "active"
    
    # Create app
    app = AIApp(
        seller_id=seller_id,
        seller_is_verified=seller_doc.get('is_verified', False),
        name=app_data.name,
        category=app_data.category,
        description=app_data.description,
        demo_url=app_data.demo_url,
        pricing_type=app_data.pricing_type,
        pricing_amount=app_data.pricing_amount,
        trust_score=trust_score,
        risk_level=risk_level,
        ai_explanation=ai_explanation,
        status=status
    )
    
    doc = app.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.ai_apps.insert_one(doc)
    
    # Check verification criteria and auto-verify if needed
    app_count = await db.ai_apps.count_documents({"seller_id": seller_id})
    if app_count >= 1 and not seller_doc.get('is_verified'):
        await db.users.update_one(
            {"id": seller_id},
            {"$set": {"is_verified": True}}
        )
        app.seller_is_verified = True
    
    return AIAppResponse(**app.model_dump())

@api_router.get("/seller/apps/{seller_id}", response_model=List[AIAppResponse])
async def get_seller_apps(seller_id: str):
    apps = await db.ai_apps.find({"seller_id": seller_id}, {"_id": 0}).to_list(1000)
    
    for app in apps:
        app['created_at'] = datetime.fromisoformat(app['created_at'])
    
    return [AIAppResponse(**app) for app in apps]

@api_router.get("/seller/earnings/{seller_id}", response_model=EarningsSummary)
async def get_seller_earnings(seller_id: str):
    # Get all purchases for seller's apps
    seller_apps = await db.ai_apps.find({"seller_id": seller_id}, {"_id": 0, "id": 1}).to_list(1000)
    app_ids = [app['id'] for app in seller_apps]
    
    purchases = await db.purchases.find({"app_id": {"$in": app_ids}}, {"_id": 0}).to_list(1000)
    
    total_sales = len(purchases)
    total_gross = sum(p.get('gross_amount', 0) for p in purchases)
    total_commission = sum(p.get('commission_amount', 0) for p in purchases)
    total_net = sum(p.get('seller_earnings', 0) for p in purchases)
    
    return EarningsSummary(
        total_sales=total_sales,
        total_gross_revenue=round(total_gross, 2),
        total_commission=round(total_commission, 2),
        total_net_earnings=round(total_net, 2),
        commission_rate=PLATFORM_COMMISSION_RATE
    )

# ==================== BUYER ROUTES ====================

@api_router.get("/apps", response_model=List[AIAppResponse])
async def get_all_apps(category: Optional[str] = None):
    query = {"status": "active"}
    if category:
        query["category"] = category
    
    apps = await db.ai_apps.find(query, {"_id": 0}).to_list(1000)
    
    for app in apps:
        app['created_at'] = datetime.fromisoformat(app['created_at'])
    
    return [AIAppResponse(**app) for app in apps]

@api_router.get("/apps/{app_id}", response_model=AIAppResponse)
async def get_app_detail(app_id: str):
    app = await db.ai_apps.find_one({"id": app_id}, {"_id": 0})
    if not app:
        raise HTTPException(status_code=404, detail="App not found")
    
    app['created_at'] = datetime.fromisoformat(app['created_at'])
    return AIAppResponse(**app)

@api_router.get("/categories", response_model=List[str])
async def get_categories():
    return ["Chatbot", "Marketing", "Resume", "Automation", "Analytics", "Content Creation", "Customer Support"]

# ==================== PURCHASE ROUTES ====================

@api_router.post("/purchases", response_model=PurchaseResponse)
async def create_purchase(purchase_data: PurchaseCreate):
    # Get app details
    app = await db.ai_apps.find_one({"id": purchase_data.app_id}, {"_id": 0})
    if not app:
        raise HTTPException(status_code=404, detail="App not found")
    
    gross_amount = app['pricing_amount']
    affiliate_code = purchase_data.affiliate_code
    affiliate_commission = 0.0
    platform_commission = 0.0
    commission_source = "none"
    
    if affiliate_code:
        # Verify affiliate exists and is active
        affiliate = await db.users.find_one({"affiliate_code": affiliate_code, "is_affiliate": True}, {"_id": 0})
        
        if affiliate:
            # Check for self-referral
            if affiliate['id'] == purchase_data.buyer_id:
                logging.warning(f"[AFFILIATE] Self-referral blocked for {affiliate['email']}")
                affiliate_code = None
            else:
                # Get commission rate with priority hierarchy
                commission_rate, commission_source = await get_commission_rate(purchase_data.app_id, affiliate_code)
                
                # Calculate commissions
                affiliate_commission = round(gross_amount * commission_rate, 2)
                platform_commission = round(gross_amount * PLATFORM_COMMISSION_RATE - affiliate_commission, 2)
                
                # Ensure platform doesn't go negative
                if platform_commission < 0:
                    platform_commission = 0
                
                # Credit affiliate balance
                await db.users.update_one(
                    {"id": affiliate['id']},
                    {"$inc": {"affiliate_balance": affiliate_commission}}
                )
                
                # Mark click as converted
                await db.affiliate_clicks.update_many(
                    {"affiliate_code": affiliate_code, "converted": False},
                    {"$set": {"converted": True}}
                )
                
                logging.info(f"[COMMISSION] App: {app['name']}, Rate: {commission_rate*100}% ({commission_source}), Affiliate: ${affiliate_commission}, Platform: ${platform_commission}")
    
    # If no affiliate, platform gets full 20%
    if not affiliate_code or affiliate_commission == 0:
        platform_commission = round(gross_amount * PLATFORM_COMMISSION_RATE, 2)
        commission_source = "none"
    
    # Calculate seller earnings (always gross - 20%)
    seller_earnings = round(gross_amount * 0.80, 2)
    total_commission = round(affiliate_commission + platform_commission, 2)
    
    # Mock Stripe payment
    logging.info(f"[MOCK STRIPE] Payment processed for ${gross_amount}")
    logging.info(f"[BREAKDOWN] Seller: ${seller_earnings}, Affiliate: ${affiliate_commission}, Platform: ${platform_commission}")
    
    # Create purchase record with commission breakdown
    purchase = Purchase(
        buyer_id=purchase_data.buyer_id,
        app_id=purchase_data.app_id,
        gross_amount=gross_amount,
        commission_amount=total_commission,
        seller_earnings=seller_earnings,
        affiliate_code=affiliate_code,
        affiliate_commission=affiliate_commission,
        platform_commission=platform_commission,
        status="completed"
    )
    
    doc = purchase.model_dump()
    doc['purchased_at'] = doc['purchased_at'].isoformat()
    await db.purchases.insert_one(doc)
    
    # Store commission record for audit trail
    if affiliate_code and affiliate_commission > 0:
        commission_record = {
            "id": str(uuid.uuid4()),
            "purchase_id": purchase.id,
            "app_id": purchase_data.app_id,
            "affiliate_code": affiliate_code,
            "commission_rate": await get_commission_rate(purchase_data.app_id, affiliate_code),
            "commission_amount": affiliate_commission,
            "commission_source": commission_source,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.commission_records.insert_one(commission_record)
    
    return PurchaseResponse(**purchase.model_dump())

@api_router.get("/purchases/{buyer_id}", response_model=List[PurchaseResponse])
async def get_user_purchases(buyer_id: str):
    purchases = await db.purchases.find({"buyer_id": buyer_id}, {"_id": 0}).to_list(1000)
    
    for purchase in purchases:
        purchase['purchased_at'] = datetime.fromisoformat(purchase['purchased_at'])
    
    return [PurchaseResponse(**purchase) for purchase in purchases]

@api_router.get("/purchases/check/{buyer_id}/{app_id}", response_model=dict)
async def check_purchase(buyer_id: str, app_id: str):
    """Check if buyer has purchased the app"""
    purchase = await db.purchases.find_one(
        {"buyer_id": buyer_id, "app_id": app_id},
        {"_id": 0}
    )
    return {"has_purchased": purchase is not None}

# ==================== REVIEW ROUTES ====================

@api_router.post("/reviews", response_model=ReviewResponse)
async def create_review(review_data: ReviewCreate):
    # Check if buyer purchased the app
    purchase = await db.purchases.find_one({
        "buyer_id": review_data.buyer_id,
        "app_id": review_data.app_id
    }, {"_id": 0})
    
    if not purchase:
        raise HTTPException(status_code=403, detail="You must purchase the app before reviewing")
    
    # Check if already reviewed
    existing_review = await db.reviews.find_one({
        "buyer_id": review_data.buyer_id,
        "app_id": review_data.app_id
    }, {"_id": 0})
    
    if existing_review:
        raise HTTPException(status_code=400, detail="You have already reviewed this app")
    
    # Validate rating
    if review_data.rating < 1 or review_data.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    # Get buyer email
    buyer = await db.users.find_one({"id": review_data.buyer_id}, {"_id": 0})
    if not buyer:
        raise HTTPException(status_code=404, detail="Buyer not found")
    
    # Create review
    review = Review(
        app_id=review_data.app_id,
        buyer_id=review_data.buyer_id,
        buyer_email=buyer['email'],
        rating=review_data.rating,
        review_text=review_data.review_text
    )
    
    doc = review.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.reviews.insert_one(doc)
    
    # Update app's average rating and review count
    await update_app_rating(review_data.app_id)
    
    return ReviewResponse(**review.model_dump())

@api_router.get("/reviews/{app_id}", response_model=List[ReviewResponse])
async def get_app_reviews(app_id: str):
    reviews = await db.reviews.find({"app_id": app_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for review in reviews:
        review['created_at'] = datetime.fromisoformat(review['created_at'])
    
    return [ReviewResponse(**review) for review in reviews]

async def update_app_rating(app_id: str):
    """Update app's average rating and review count"""
    reviews = await db.reviews.find({"app_id": app_id}, {"_id": 0}).to_list(1000)
    
    if reviews:
        avg_rating = sum(r['rating'] for r in reviews) / len(reviews)
        await db.ai_apps.update_one(
            {"id": app_id},
            {"$set": {
                "average_rating": round(avg_rating, 1),
                "review_count": len(reviews)
            }}
        )

# ==================== ADMIN ROUTES ====================

@api_router.get("/admin/dashboard", response_model=AdminDashboardStats)
async def get_admin_dashboard():
    """Get admin dashboard statistics"""
    # User stats
    total_users = await db.users.count_documents({})
    total_sellers = await db.users.count_documents({"role": "seller"})
    total_affiliates = await db.users.count_documents({"is_affiliate": True})
    
    # App stats
    total_apps = await db.ai_apps.count_documents({})
    active_apps = await db.ai_apps.count_documents({"status": "active"})
    pending_approvals = await db.ai_apps.count_documents({"approval_status": "pending"})
    
    # Purchase stats
    purchases = await db.purchases.find({}, {"_id": 0}).to_list(10000)
    total_purchases = len(purchases)
    total_revenue = sum(p.get('gross_amount', 0) for p in purchases)
    platform_revenue = sum(p.get('platform_commission', 0) for p in purchases)
    
    return AdminDashboardStats(
        total_users=total_users,
        total_sellers=total_sellers,
        total_affiliates=total_affiliates,
        total_revenue=round(total_revenue, 2),
        platform_revenue=round(platform_revenue, 2),
        pending_approvals=pending_approvals,
        total_apps=total_apps,
        active_apps=active_apps,
        total_purchases=total_purchases
    )

@api_router.post("/admin/verify-seller/{seller_id}", response_model=dict)
async def verify_seller(seller_id: str):
    """Admin action to manually verify a seller"""
    result = await db.users.update_one(
        {"id": seller_id},
        {"$set": {"is_verified": True}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Seller not found or already verified")
    
    # Update all seller's apps
    await db.ai_apps.update_many(
        {"seller_id": seller_id},
        {"$set": {"seller_is_verified": True}}
    )
    
    return {"message": "Seller verified successfully"}

@api_router.post("/admin/unverify-seller/{seller_id}", response_model=dict)
async def unverify_seller(seller_id: str):
    """Admin action to unverify a seller"""
    result = await db.users.update_one(
        {"id": seller_id},
        {"$set": {"is_verified": False}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Seller not found")
    
    # Update all seller's apps
    await db.ai_apps.update_many(
        {"seller_id": seller_id},
        {"$set": {"seller_is_verified": False}}
    )
    
    return {"message": "Seller unverified"}

@api_router.get("/admin/sellers", response_model=List[UserResponse])
async def get_all_sellers():
    """Get all sellers for admin panel"""
    sellers = await db.users.find({"role": "seller"}, {"_id": 0}).to_list(1000)
    
    for seller in sellers:
        seller['account_created_date'] = datetime.fromisoformat(seller['account_created_date'])
        if seller.get('affiliate_joined_date'):
            seller['affiliate_joined_date'] = datetime.fromisoformat(seller['affiliate_joined_date'])
    
    return [UserResponse(**seller) for seller in sellers]

@api_router.post("/admin/seller-action", response_model=dict)
async def seller_action(action_request: SellerActionRequest):
    """Admin action to block/suspend/activate seller"""
    action = action_request.action
    seller_id = action_request.seller_id
    
    update_data = {}
    if action == "block":
        update_data = {"is_blocked": True, "is_suspended": False}
        message = "Seller blocked successfully"
    elif action == "suspend":
        update_data = {"is_suspended": True, "is_blocked": False}
        message = "Seller suspended successfully"
    elif action == "activate":
        update_data = {"is_blocked": False, "is_suspended": False}
        message = "Seller activated successfully"
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    result = await db.users.update_one(
        {"id": seller_id, "role": "seller"},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Seller not found")
    
    # If blocked or suspended, hide all their apps
    if action in ["block", "suspend"]:
        await db.ai_apps.update_many(
            {"seller_id": seller_id},
            {"$set": {"status": "hidden"}}
        )
    
    return {"message": message}

@api_router.get("/admin/apps", response_model=List[AIAppResponse])
async def get_all_apps_admin():
    """Get all apps including hidden ones for admin"""
    apps = await db.ai_apps.find({}, {"_id": 0}).to_list(1000)
    
    for app in apps:
        app['created_at'] = datetime.fromisoformat(app['created_at'])
    
    return [AIAppResponse(**app) for app in apps]

@api_router.post("/admin/app-action", response_model=dict)
async def app_action(action_request: AppActionRequest):
    """Admin action to approve/reject/hide/show app or update risk level"""
    action = action_request.action
    app_id = action_request.app_id
    
    update_data = {}
    message = ""
    
    if action == "approve":
        update_data = {"approval_status": "approved", "status": "active"}
        message = "App approved successfully"
    elif action == "reject":
        update_data = {"approval_status": "rejected", "status": "hidden"}
        message = "App rejected"
    elif action == "hide":
        update_data = {"status": "hidden"}
        message = "App hidden"
    elif action == "show":
        update_data = {"status": "active"}
        message = "App made visible"
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    # Update risk level if provided
    if action_request.risk_level:
        update_data["risk_level"] = action_request.risk_level
        message += f" with risk level: {action_request.risk_level}"
    
    result = await db.ai_apps.update_one(
        {"id": app_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="App not found")
    
    return {"message": message}

@api_router.get("/admin/purchases")
async def get_all_purchases_admin():
    """Get all purchases with details for admin monitoring"""
    purchases = await db.purchases.find({}, {"_id": 0}).to_list(10000)
    
    result = []
    for purchase in purchases:
        # Get app and buyer details
        app = await db.ai_apps.find_one({"id": purchase['app_id']}, {"_id": 0, "name": 1, "seller_id": 1})
        buyer = await db.users.find_one({"id": purchase['buyer_id']}, {"_id": 0, "email": 1})
        seller = None
        if app:
            seller = await db.users.find_one({"id": app.get('seller_id')}, {"_id": 0, "email": 1})
        
        purchase['purchased_at'] = datetime.fromisoformat(purchase['purchased_at'])
        result.append({
            **purchase,
            "app_name": app.get('name', 'Unknown') if app else 'Unknown',
            "buyer_email": buyer.get('email', 'Unknown') if buyer else 'Unknown',
            "seller_email": seller.get('email', 'Unknown') if seller else 'Unknown'
        })
    
    return result

@api_router.get("/admin/affiliates")
async def get_all_affiliates_admin():
    """Get all affiliates with stats for admin"""
    affiliates = await db.users.find({"is_affiliate": True}, {"_id": 0}).to_list(1000)
    
    result = []
    for affiliate in affiliates:
        # Get affiliate stats
        purchases = await db.purchases.find({"affiliate_code": affiliate.get('affiliate_code')}, {"_id": 0}).to_list(1000)
        clicks = await db.affiliate_clicks.count_documents({"affiliate_code": affiliate.get('affiliate_code')})
        
        total_commission = sum(p.get('affiliate_commission', 0) for p in purchases)
        
        affiliate['account_created_date'] = datetime.fromisoformat(affiliate['account_created_date'])
        if affiliate.get('affiliate_joined_date'):
            affiliate['affiliate_joined_date'] = datetime.fromisoformat(affiliate['affiliate_joined_date'])
        
        result.append({
            **affiliate,
            "total_clicks": clicks,
            "total_sales": len(purchases),
            "total_commission": round(total_commission, 2)
        })
    
    return result

@api_router.post("/admin/affiliate-action", response_model=dict)
async def affiliate_action(user_id: str, action: str):
    """Admin action to enable/disable affiliate account"""
    if action not in ["enable", "disable"]:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    is_affiliate = action == "enable"
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_affiliate": is_affiliate}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    message = "Affiliate account enabled" if is_affiliate else "Affiliate account disabled"
    return {"message": message}

# ==================== COMMISSION MANAGEMENT ROUTES ====================

@api_router.get("/admin/settings/global-commission", response_model=dict)
async def get_global_commission():
    """Get global default commission rate"""
    settings = await db.global_settings.find_one({"id": "global_settings"}, {"_id": 0})
    if not settings:
        # Create default settings
        default_settings = GlobalSettings()
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.global_settings.insert_one(doc)
        return {"default_affiliate_commission": 0.10}
    
    return {"default_affiliate_commission": settings.get('default_affiliate_commission', 0.10)}

@api_router.post("/admin/settings/global-commission", response_model=dict)
async def set_global_commission(commission: SetCommissionRequest):
    """Set global default commission rate"""
    if commission.rate < 0 or commission.rate > 1:
        raise HTTPException(status_code=400, detail="Commission rate must be between 0 and 1 (0% to 100%)")
    
    await db.global_settings.update_one(
        {"id": "global_settings"},
        {"$set": {
            "default_affiliate_commission": commission.rate,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    return {
        "message": f"Global commission set to {commission.rate*100}%",
        "rate": commission.rate
    }

@api_router.post("/admin/affiliate-commission/{affiliate_id}", response_model=dict)
async def set_affiliate_commission(affiliate_id: str, commission: SetCommissionRequest):
    """Set custom commission rate for specific affiliate"""
    if commission.rate < 0 or commission.rate > 1:
        raise HTTPException(status_code=400, detail="Commission rate must be between 0 and 1")
    
    result = await db.users.update_one(
        {"id": affiliate_id, "is_affiliate": True},
        {"$set": {"custom_affiliate_commission": commission.rate}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Affiliate not found")
    
    return {
        "message": f"Affiliate commission set to {commission.rate*100}%",
        "rate": commission.rate
    }

@api_router.delete("/admin/affiliate-commission/{affiliate_id}", response_model=dict)
async def reset_affiliate_commission(affiliate_id: str):
    """Reset affiliate to use global default commission"""
    result = await db.users.update_one(
        {"id": affiliate_id, "is_affiliate": True},
        {"$unset": {"custom_affiliate_commission": ""}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Affiliate not found")
    
    return {"message": "Affiliate commission reset to global default"}

@api_router.post("/admin/app-commission/{app_id}", response_model=dict)
async def set_app_commission(app_id: str, commission: SetCommissionRequest):
    """Set custom commission rate for specific app"""
    if commission.rate < 0 or commission.rate > 1:
        raise HTTPException(status_code=400, detail="Commission rate must be between 0 and 1")
    
    result = await db.ai_apps.update_one(
        {"id": app_id},
        {"$set": {"custom_commission_rate": commission.rate}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="App not found")
    
    return {
        "message": f"App commission set to {commission.rate*100}%",
        "rate": commission.rate
    }

@api_router.delete("/admin/app-commission/{app_id}", response_model=dict)
async def reset_app_commission(app_id: str):
    """Reset app to use default commission"""
    result = await db.ai_apps.update_one(
        {"id": app_id},
        {"$unset": {"custom_commission_rate": ""}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="App not found")
    
    return {"message": "App commission reset to default"}

@api_router.get("/admin/commission-breakdown/{purchase_id}")
async def get_commission_breakdown_admin(purchase_id: str):
    """Get detailed commission breakdown for a purchase"""
    purchase = await db.purchases.find_one({"id": purchase_id}, {"_id": 0})
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    
    app = await db.ai_apps.find_one({"id": purchase['app_id']}, {"_id": 0})
    
    # Calculate commission rate used
    commission_rate = 0
    commission_source = "none"
    if purchase.get('affiliate_commission', 0) > 0:
        commission_rate = purchase['affiliate_commission'] / purchase['gross_amount']
        # Try to determine source
        if app and app.get('custom_commission_rate') is not None:
            commission_source = "app_specific"
        else:
            affiliate = await db.users.find_one(
                {"affiliate_code": purchase.get('affiliate_code')},
                {"_id": 0}
            )
            if affiliate and affiliate.get('custom_affiliate_commission') is not None:
                commission_source = "affiliate_specific"
            else:
                commission_source = "global_default"
    
    return CommissionBreakdown(
        product_price=purchase['gross_amount'],
        affiliate_commission_percent=round(commission_rate * 100, 2),
        affiliate_commission_amount=purchase.get('affiliate_commission', 0),
        platform_commission_amount=purchase.get('platform_commission', 0),
        seller_payout=purchase['seller_earnings'],
        commission_source=commission_source
    )

# ==================== AFFILIATE PRODUCT & EARNINGS ROUTES ====================

@api_router.get("/affiliate/products/{user_id}")
async def get_affiliate_products(user_id: str):
    """Get all products with commission rates for affiliate"""
    user = await db.users.find_one({"id": user_id, "is_affiliate": True}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Affiliate not found")
    
    affiliate_code = user['affiliate_code']
    
    # Get all active apps
    apps = await db.ai_apps.find({"status": "active"}, {"_id": 0}).to_list(1000)
    
    result = []
    for app in apps:
        # Get commission rate for this app
        commission_rate, _ = await get_commission_rate(app['id'], affiliate_code)
        commission_amount = round(app['pricing_amount'] * commission_rate, 2)
        
        # Get stats for this app
        clicks = await db.affiliate_clicks.count_documents({
            "affiliate_code": affiliate_code
        })
        
        purchases = await db.purchases.find({
            "app_id": app['id'],
            "affiliate_code": affiliate_code
        }, {"_id": 0}).to_list(1000)
        
        total_sales = len(purchases)
        total_earned = sum(p.get('affiliate_commission', 0) for p in purchases)
        
        referral_link = f"{os.environ.get('FRONTEND_URL', 'http://localhost:3000')}/marketplace?ref={affiliate_code}&app={app['id']}"
        
        result.append(AffiliateProductInfo(
            app_id=app['id'],
            app_name=app['name'],
            category=app['category'],
            price=app['pricing_amount'],
            commission_rate=round(commission_rate * 100, 2),
            commission_amount_per_sale=commission_amount,
            referral_link=referral_link,
            total_clicks=clicks,
            total_sales=total_sales,
            total_earned=round(total_earned, 2)
        ))
    
    return result

@api_router.get("/affiliate/earnings-breakdown/{user_id}")
async def get_affiliate_earnings_breakdown(user_id: str):
    """Get detailed earnings breakdown for affiliate"""
    user = await db.users.find_one({"id": user_id, "is_affiliate": True}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Affiliate not found")
    
    affiliate_code = user['affiliate_code']
    
    # Get all purchases
    purchases = await db.purchases.find({"affiliate_code": affiliate_code}, {"_id": 0}).to_list(1000)
    
    total_earned = sum(p.get('affiliate_commission', 0) for p in purchases)
    pending_balance = user.get('affiliate_balance', 0)
    paid_out = total_earned - pending_balance
    
    return {
        "total_earned": round(total_earned, 2),
        "pending_balance": round(pending_balance, 2),
        "paid_out": round(paid_out, 2),
        "total_sales": len(purchases),
        "custom_commission": user.get('custom_affiliate_commission'),
        "using_custom_rate": user.get('custom_affiliate_commission') is not None
    }

# ==================== AFFILIATE ROUTES ====================

@api_router.post("/affiliate/join", response_model=dict)
async def join_affiliate_program(user_id: str):
    """User becomes an affiliate"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.get('is_affiliate'):
        raise HTTPException(status_code=400, detail="Already an affiliate")
    
    # Generate unique affiliate code
    affiliate_code = generate_affiliate_code()
    
    # Ensure code is unique
    while await db.users.find_one({"affiliate_code": affiliate_code}, {"_id": 0}):
        affiliate_code = generate_affiliate_code()
    
    # Update user
    await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "is_affiliate": True,
            "affiliate_code": affiliate_code,
            "affiliate_balance": 0.0,
            "affiliate_joined_date": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    logging.info(f"[AFFILIATE] New affiliate: {user['email']} - Code: {affiliate_code}")
    
    return {
        "message": "Successfully joined affiliate program",
        "affiliate_code": affiliate_code
    }

@api_router.get("/affiliate/stats/{user_id}", response_model=AffiliateStats)
async def get_affiliate_stats(user_id: str):
    """Get affiliate statistics"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user or not user.get('is_affiliate'):
        raise HTTPException(status_code=404, detail="Affiliate not found")
    
    affiliate_code = user['affiliate_code']
    
    # Get click stats
    total_clicks = await db.affiliate_clicks.count_documents({"affiliate_code": affiliate_code})
    total_conversions = await db.affiliate_clicks.count_documents({"affiliate_code": affiliate_code, "converted": True})
    
    # Get purchase stats
    purchases = await db.purchases.find({"affiliate_code": affiliate_code}, {"_id": 0}).to_list(1000)
    total_sales = len(purchases)
    total_commission = sum(p.get('affiliate_commission', 0) for p in purchases)
    
    conversion_rate = (total_conversions / total_clicks * 100) if total_clicks > 0 else 0.0
    
    return AffiliateStats(
        total_clicks=total_clicks,
        total_conversions=total_conversions,
        total_sales=total_sales,
        total_commission=round(total_commission, 2),
        pending_balance=user.get('affiliate_balance', 0.0),
        conversion_rate=round(conversion_rate, 1)
    )

@api_router.post("/affiliate/track-click", response_model=dict)
async def track_affiliate_click(click_data: AffiliateClickTrack):
    """Track affiliate click"""
    # Verify affiliate exists
    affiliate = await db.users.find_one({"affiliate_code": click_data.affiliate_code, "is_affiliate": True}, {"_id": 0})
    if not affiliate:
        raise HTTPException(status_code=404, detail="Invalid affiliate code")
    
    # Create click record
    click = AffiliateClick(
        affiliate_code=click_data.affiliate_code,
        visitor_ip=click_data.visitor_ip,
        converted=False
    )
    
    doc = click.model_dump()
    doc['clicked_at'] = doc['clicked_at'].isoformat()
    await db.affiliate_clicks.insert_one(doc)
    
    return {"message": "Click tracked successfully"}

@api_router.get("/affiliate/purchases/{user_id}")
async def get_affiliate_purchases(user_id: str):
    """Get purchases made through affiliate link"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user or not user.get('is_affiliate'):
        raise HTTPException(status_code=404, detail="Affiliate not found")
    
    affiliate_code = user['affiliate_code']
    
    # Get purchases with affiliate code
    purchases = await db.purchases.find({"affiliate_code": affiliate_code}, {"_id": 0}).to_list(1000)
    
    # Get app details for each purchase
    result = []
    for purchase in purchases:
        app = await db.ai_apps.find_one({"id": purchase['app_id']}, {"_id": 0, "name": 1, "pricing_amount": 1})
        buyer = await db.users.find_one({"id": purchase['buyer_id']}, {"_id": 0, "email": 1})
        
        purchase['purchased_at'] = datetime.fromisoformat(purchase['purchased_at'])
        result.append({
            **purchase,
            "app_name": app.get('name', 'Unknown') if app else 'Unknown',
            "buyer_email": buyer.get('email', 'Unknown') if buyer else 'Unknown'
        })
    
    return result

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "AI App Market API", "version": "2.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
