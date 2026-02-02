"""
Seed script to populate the database with sample AI apps
Run: python seed_data.py
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path
from passlib.context import CryptContext
from datetime import datetime, timezone, timedelta
import uuid

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_database():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("Seeding database with sample data...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.ai_apps.delete_many({})
    await db.purchases.delete_many({})
    print("Cleared existing data")
    
    # Create sample users
    seller1_id = str(uuid.uuid4())
    seller2_id = str(uuid.uuid4())
    buyer1_id = str(uuid.uuid4())
    
    users = [
        {
            "id": seller1_id,
            "email": "seller@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "seller",
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=60)).isoformat()
        },
        {
            "id": seller2_id,
            "email": "newseller@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "seller",
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat()
        },
        {
            "id": buyer1_id,
            "email": "buyer@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "buyer",
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        }
    ]
    
    await db.users.insert_many(users)
    print(f"Created {len(users)} sample users")
    
    # Create sample AI apps with different trust scores
    apps = [
        {
            "id": str(uuid.uuid4()),
            "seller_id": seller1_id,
            "name": "SmartChat Pro",
            "category": "Chatbot",
            "description": "An advanced AI chatbot powered by GPT technology. Features include multi-language support, sentiment analysis, custom training on your data, and seamless integration with popular platforms. Perfect for customer service, lead generation, and user engagement.",
            "demo_url": "https://demo.smartchat.example.com",
            "pricing_type": "monthly",
            "pricing_amount": 49.99,
            "trust_score": 80,
            "risk_level": "Verified Safe",
            "ai_explanation": "This app scores highly due to its comprehensive description, working demo link, and experienced seller with a 60-day track record. The pricing is clear and reasonable for the monthly subscription model. Buyers can trust this app has been properly vetted.",
            "status": "active",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=45)).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "seller_id": seller1_id,
            "name": "ResumeCraft AI",
            "category": "Resume",
            "description": "AI-powered resume builder that helps you create professional resumes in minutes. Includes ATS optimization, industry-specific templates, and personalized suggestions.",
            "demo_url": "https://demo.resumecraft.example.com",
            "pricing_type": "one-time",
            "pricing_amount": 29.99,
            "trust_score": 70,
            "risk_level": "Verified Safe",
            "ai_explanation": "A solid offering with clear value proposition and demo access. The established seller and transparent one-time pricing contribute to the trustworthiness. Minor deductions for shorter description length, but overall a safe choice for buyers.",
            "status": "active",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "seller_id": seller2_id,
            "name": "Marketing Genius",
            "category": "Marketing",
            "description": "Revolutionary AI tool that will transform your marketing! Get amazing results fast with our groundbreaking technology.",
            "demo_url": None,
            "pricing_type": "monthly",
            "pricing_amount": 199.99,
            "trust_score": 40,
            "risk_level": "Medium Risk",
            "ai_explanation": "This app raises some concerns: vague marketing claims ('revolutionary', 'amazing', 'groundbreaking'), no demo provided, relatively new seller (15 days), and high pricing without clear justification. Buyers should exercise caution and request more details before purchasing.",
            "status": "active",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "seller_id": seller2_id,
            "name": "ContentFlow AI",
            "category": "Content Creation",
            "description": "AI content generator for blogs, social media, and marketing materials. Create engaging content quickly with our intelligent writing assistant.",
            "demo_url": None,
            "pricing_type": "monthly",
            "pricing_amount": 39.99,
            "trust_score": 50,
            "risk_level": "Medium Risk",
            "ai_explanation": "Moderate trust score due to new seller account and missing demo. The description is adequate but could be more detailed. Pricing appears reasonable. Buyers should verify functionality before committing to a subscription.",
            "status": "active",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat()
        }
    ]
    
    await db.ai_apps.insert_many(apps)
    print(f"Created {len(apps)} sample AI apps")
    
    print("\nSample login credentials:")
    print("Seller: seller@example.com / password123")
    print("Buyer: buyer@example.com / password123")
    print("\nDatabase seeding completed successfully!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
