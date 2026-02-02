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

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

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
    account_created_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserResponse(BaseModel):
    id: str
    email: str
    role: str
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
    name: str
    category: str
    description: str
    demo_url: Optional[str] = None
    pricing_type: str
    pricing_amount: float
    trust_score: int = 0
    risk_level: str = "Medium Risk"
    ai_explanation: str = ""
    status: str = "active"  # active, hidden
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AIAppResponse(BaseModel):
    id: str
    seller_id: str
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
    created_at: datetime

class PurchaseCreate(BaseModel):
    app_id: str
    buyer_id: str

class Purchase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    buyer_id: str
    app_id: str
    amount: float
    status: str = "completed"
    purchased_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PurchaseResponse(BaseModel):
    id: str
    buyer_id: str
    app_id: str
    amount: float
    status: str
    purchased_at: datetime

class OTPVerify(BaseModel):
    email: EmailStr
    otp: str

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

@api_router.post("/auth/signup", response_model=dict)
async def signup(user_data: UserSignup):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Generate mock OTP
    otp = str(random.randint(100000, 999999))
    logging.info(f"[MOCK OTP] Email: {user_data.email}, OTP: {otp}")
    
    # Hash password
    password_hash = pwd_context.hash(user_data.password)
    
    # Create user
    user = User(
        email=user_data.email,
        password_hash=password_hash,
        role=user_data.role
    )
    
    doc = user.model_dump()
    doc['account_created_date'] = doc['account_created_date'].isoformat()
    await db.users.insert_one(doc)
    
    return {"message": "Signup successful. OTP sent to email (check console).", "otp": otp, "email": user_data.email}

@api_router.post("/auth/verify-otp", response_model=dict)
async def verify_otp(otp_data: OTPVerify):
    # Mock OTP verification - accept any 6-digit OTP
    if len(otp_data.otp) == 6 and otp_data.otp.isdigit():
        user_doc = await db.users.find_one({"email": otp_data.email}, {"_id": 0})
        if user_doc:
            user_doc['account_created_date'] = datetime.fromisoformat(user_doc['account_created_date'])
            user = UserResponse(**user_doc)
            return {"message": "OTP verified", "user": user.model_dump()}
        else:
            raise HTTPException(status_code=404, detail="User not found")
    else:
        raise HTTPException(status_code=400, detail="Invalid OTP")

@api_router.post("/auth/login", response_model=dict)
async def login(login_data: UserLogin):
    user_doc = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not pwd_context.verify(login_data.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_doc['account_created_date'] = datetime.fromisoformat(user_doc['account_created_date'])
    user = UserResponse(**user_doc)
    return {"message": "Login successful", "user": user.model_dump()}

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
    
    return AIAppResponse(**app.model_dump())

@api_router.get("/seller/apps/{seller_id}", response_model=List[AIAppResponse])
async def get_seller_apps(seller_id: str):
    apps = await db.ai_apps.find({"seller_id": seller_id}, {"_id": 0}).to_list(1000)
    
    for app in apps:
        app['created_at'] = datetime.fromisoformat(app['created_at'])
    
    return [AIAppResponse(**app) for app in apps]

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
    
    # Mock Stripe payment
    logging.info(f"[MOCK STRIPE] Payment processed for ${app['pricing_amount']}")
    
    # Create purchase record
    purchase = Purchase(
        buyer_id=purchase_data.buyer_id,
        app_id=purchase_data.app_id,
        amount=app['pricing_amount'],
        status="completed"
    )
    
    doc = purchase.model_dump()
    doc['purchased_at'] = doc['purchased_at'].isoformat()
    await db.purchases.insert_one(doc)
    
    return PurchaseResponse(**purchase.model_dump())

@api_router.get("/purchases/{buyer_id}", response_model=List[PurchaseResponse])
async def get_user_purchases(buyer_id: str):
    purchases = await db.purchases.find({"buyer_id": buyer_id}, {"_id": 0}).to_list(1000)
    
    for purchase in purchases:
        purchase['purchased_at'] = datetime.fromisoformat(purchase['purchased_at'])
    
    return [PurchaseResponse(**purchase) for purchase in purchases]

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "AI App Market API", "version": "1.0"}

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