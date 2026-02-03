"""
Updated seed script with Phase 2 features:
- Seller verification
- Reviews and ratings
- Commission data in purchases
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
PLATFORM_COMMISSION_RATE = 0.20

async def seed_database():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("Seeding database with Phase 2 data...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.ai_apps.delete_many({})
    await db.purchases.delete_many({})
    await db.reviews.delete_many({})
    await db.affiliate_clicks.delete_many({})
    print("Cleared existing data")
    
    # Create sample users
    seller1_id = str(uuid.uuid4())
    seller2_id = str(uuid.uuid4())
    buyer1_id = str(uuid.uuid4())
    buyer2_id = str(uuid.uuid4())
    admin_id = str(uuid.uuid4())
    
    users = [
        {
            "id": seller1_id,
            "email": "seller@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "seller",
            "is_verified": True,
            "is_affiliate": True,
            "affiliate_code": "SELL2024",
            "affiliate_balance": 15.99,
            "affiliate_joined_date": (datetime.now(timezone.utc) - timedelta(days=50)).isoformat(),
            "custom_affiliate_commission": 0.15,  # 15% custom rate
            "is_blocked": False,
            "is_suspended": False,
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=60)).isoformat()
        },
        {
            "id": seller2_id,
            "email": "newseller@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "seller",
            "is_verified": True,
            "is_affiliate": False,
            "affiliate_code": None,
            "affiliate_balance": 0.0,
            "affiliate_joined_date": None,
            "is_blocked": False,
            "is_suspended": False,
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat()
        },
        {
            "id": buyer1_id,
            "email": "buyer@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "buyer",
            "is_verified": True,
            "is_affiliate": True,
            "affiliate_code": "BUY2024X",
            "affiliate_balance": 4.0,
            "affiliate_joined_date": (datetime.now(timezone.utc) - timedelta(days=25)).isoformat(),
            "custom_affiliate_commission": None,  # Uses global default
            "is_blocked": False,
            "is_suspended": False,
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        },
        {
            "id": buyer2_id,
            "email": "buyer2@example.com",
            "password_hash": pwd_context.hash("password123"),
            "role": "buyer",
            "is_verified": True,
            "is_affiliate": False,
            "affiliate_code": None,
            "affiliate_balance": 0.0,
            "affiliate_joined_date": None,
            "is_blocked": False,
            "is_suspended": False,
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=45)).isoformat()
        },
        {
            "id": admin_id,
            "email": "admin@example.com",
            "password_hash": pwd_context.hash("admin123"),
            "role": "admin",
            "is_verified": True,
            "is_affiliate": False,
            "affiliate_code": None,
            "affiliate_balance": 0.0,
            "affiliate_joined_date": None,
            "is_blocked": False,
            "is_suspended": False,
            "account_created_date": (datetime.now(timezone.utc) - timedelta(days=365)).isoformat()
        }
    ]
    
    await db.users.insert_many(users)
    print(f"Created {len(users)} sample users")
    
    # Create sample AI apps
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    app4_id = str(uuid.uuid4())
    
    apps = [
        {
            "id": app1_id,
            "seller_id": seller1_id,
            "seller_is_verified": True,
            "name": "SmartChat Pro",
            "category": "Chatbot",
            "description": "An advanced AI chatbot powered by GPT technology. Features include multi-language support, sentiment analysis, custom training on your data, and seamless integration with popular platforms. Perfect for customer service, lead generation, and user engagement.",
            "demo_url": "https://demo.smartchat.example.com",
            "pricing_type": "monthly",
            "pricing_amount": 49.99,
            "trust_score": 80,
            "risk_level": "Verified Safe",
            "ai_explanation": "This app scores highly due to its comprehensive description, working demo link, and experienced verified seller with a 60-day track record. The pricing is clear and reasonable for the monthly subscription model. Buyers can trust this app has been properly vetted.",
            "status": "active",
            "approval_status": "approved",
            "custom_commission_rate": 0.12,  # 12% custom rate for this app
            "average_rating": 4.5,
            "review_count": 2,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=45)).isoformat()
        },
        {
            "id": app2_id,
            "seller_id": seller1_id,
            "seller_is_verified": True,
            "name": "ResumeCraft AI",
            "category": "Resume",
            "description": "AI-powered resume builder that helps you create professional resumes in minutes. Includes ATS optimization, industry-specific templates, and personalized suggestions.",
            "demo_url": "https://demo.resumecraft.example.com",
            "pricing_type": "one-time",
            "pricing_amount": 29.99,
            "trust_score": 70,
            "risk_level": "Verified Safe",
            "ai_explanation": "A solid offering with clear value proposition and demo access. The verified seller and transparent one-time pricing contribute to the trustworthiness. Minor deductions for shorter description length, but overall a safe choice for buyers.",
            "status": "active",
            "approval_status": "approved",
            "average_rating": 4.0,
            "review_count": 1,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        },
        {
            "id": app3_id,
            "seller_id": seller2_id,
            "seller_is_verified": False,
            "name": "Marketing Genius",
            "category": "Marketing",
            "description": "Revolutionary AI tool that will transform your marketing! Get amazing results fast with our groundbreaking technology.",
            "demo_url": None,
            "pricing_type": "monthly",
            "pricing_amount": 199.99,
            "trust_score": 40,
            "risk_level": "Medium Risk",
            "ai_explanation": "This app raises some concerns: vague marketing claims, no demo provided, unverified seller, and high pricing without clear justification. Buyers should exercise caution and request more details before purchasing.",
            "status": "active",
            "approval_status": "approved",
            "average_rating": 0.0,
            "review_count": 0,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
        },
        {
            "id": app4_id,
            "seller_id": seller2_id,
            "seller_is_verified": False,
            "name": "ContentFlow AI",
            "category": "Content Creation",
            "description": "AI content generator for blogs, social media, and marketing materials. Create engaging content quickly with our intelligent writing assistant.",
            "demo_url": None,
            "pricing_type": "monthly",
            "pricing_amount": 39.99,
            "trust_score": 50,
            "risk_level": "Medium Risk",
            "ai_explanation": "Moderate trust score due to unverified seller and missing demo. The description is adequate but could be more detailed. Pricing appears reasonable. Buyers should verify functionality before committing to a subscription.",
            "status": "active",
            "approval_status": "approved",
            "average_rating": 3.5,
            "review_count": 1,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat()
        }
    ]
    
    await db.ai_apps.insert_many(apps)
    print(f"Created {len(apps)} sample AI apps")
    
    # Create sample purchases with commission data
    purchase1_id = str(uuid.uuid4())
    purchase2_id = str(uuid.uuid4())
    purchase3_id = str(uuid.uuid4())
    
    purchases = [
        {
            "id": purchase1_id,
            "buyer_id": buyer1_id,
            "app_id": app1_id,
            "gross_amount": 49.99,
            "commission_amount": round(49.99 * 0.20, 2),
            "seller_earnings": round(49.99 * 0.80, 2),
            "affiliate_code": None,
            "affiliate_commission": 0.0,
            "platform_commission": round(49.99 * 0.20, 2),
            "status": "completed",
            "purchased_at": (datetime.now(timezone.utc) - timedelta(days=20)).isoformat()
        },
        {
            "id": purchase2_id,
            "buyer_id": buyer1_id,
            "app_id": app2_id,
            "gross_amount": 29.99,
            "commission_amount": round(29.99 * 0.20, 2),
            "seller_earnings": round(29.99 * 0.80, 2),
            "affiliate_code": None,
            "affiliate_commission": 0.0,
            "platform_commission": round(29.99 * 0.20, 2),
            "status": "completed",
            "purchased_at": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat()
        },
        {
            "id": purchase3_id,
            "buyer_id": buyer2_id,
            "app_id": app4_id,
            "gross_amount": 39.99,
            "commission_amount": round(39.99 * 0.20, 2),
            "seller_earnings": round(39.99 * 0.80, 2),
            "affiliate_code": "BUY2024X",  # Via buyer1's affiliate link
            "affiliate_commission": round(39.99 * 0.10, 2),
            "platform_commission": round(39.99 * 0.10, 2),
            "status": "completed",
            "purchased_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()
        }
    ]
    
    await db.purchases.insert_many(purchases)
    print(f"Created {len(purchases)} sample purchases with commission data")
    
    # Create sample reviews
    review1_id = str(uuid.uuid4())
    review2_id = str(uuid.uuid4())
    review3_id = str(uuid.uuid4())
    
    reviews = [
        {
            "id": review1_id,
            "app_id": app1_id,
            "buyer_id": buyer1_id,
            "buyer_email": "buyer@example.com",
            "rating": 5,
            "review_text": "Excellent chatbot solution! The AI is very responsive and the integration was seamless. Highly recommend for customer service teams.",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=18)).isoformat()
        },
        {
            "id": review2_id,
            "app_id": app1_id,
            "buyer_id": buyer2_id,
            "buyer_email": "buyer2@example.com",
            "rating": 4,
            "review_text": "Great product overall. The multi-language support is impressive. Could use more customization options though.",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
        },
        {
            "id": review3_id,
            "app_id": app2_id,
            "buyer_id": buyer1_id,
            "buyer_email": "buyer@example.com",
            "rating": 4,
            "review_text": "Solid resume builder with good templates. The ATS optimization feature is very helpful. Worth the one-time price.",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=12)).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "app_id": app4_id,
            "buyer_id": buyer2_id,
            "buyer_email": "buyer2@example.com",
            "rating": 3.5,
            "review_text": "Decent content generator but could use more variety in writing styles. Good for basic content needs.",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        }
    ]
    
    # Note: buyer2 needs a purchase for app1 to leave a review
    purchase4 = {
        "id": str(uuid.uuid4()),
        "buyer_id": buyer2_id,
        "app_id": app1_id,
        "gross_amount": 49.99,
        "commission_amount": round(49.99 * PLATFORM_COMMISSION_RATE, 2),
        "seller_earnings": round(49.99 * (1 - PLATFORM_COMMISSION_RATE), 2),
        "status": "completed",
        "purchased_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat()
    }
    await db.purchases.insert_one(purchase4)
    
    await db.reviews.insert_many(reviews)
    print(f"Created {len(reviews)} sample reviews")
    
    # Create sample affiliate clicks
    affiliate_clicks = [
        {
            "id": str(uuid.uuid4()),
            "affiliate_code": "BUY2024X",
            "visitor_ip": "192.168.1.1",
            "clicked_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat(),
            "converted": False
        },
        {
            "id": str(uuid.uuid4()),
            "affiliate_code": "BUY2024X",
            "visitor_ip": "192.168.1.2",
            "clicked_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
            "converted": True
        },
        {
            "id": str(uuid.uuid4()),
            "affiliate_code": "BUY2024X",
            "visitor_ip": "192.168.1.3",
            "clicked_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat(),
            "converted": True
        },
        {
            "id": str(uuid.uuid4()),
            "affiliate_code": "SELL2024",
            "visitor_ip": "192.168.1.4",
            "clicked_at": (datetime.now(timezone.utc) - timedelta(days=12)).isoformat(),
            "converted": False
        },
        {
            "id": str(uuid.uuid4()),
            "affiliate_code": "SELL2024",
            "visitor_ip": "192.168.1.5",
            "clicked_at": (datetime.now(timezone.utc) - timedelta(days=8)).isoformat(),
            "converted": False
        }
    ]
    
    await db.affiliate_clicks.insert_many(affiliate_clicks)
    print(f"Created {len(affiliate_clicks)} sample affiliate clicks")
    
    print("\n" + "="*60)
    print("AFFILIATE SYSTEM - Sample login credentials:")
    print("="*60)
    print("Verified Seller (Affiliate): seller@example.com / password123")
    print("  Affiliate Code: SELL2024")
    print("  Balance: $15.99")
    print("\nBuyer 1 (Affiliate): buyer@example.com / password123")
    print("  Affiliate Code: BUY2024X")
    print("  Balance: $4.00")
    print("  Referred: 1 sale")
    print("\nBuyer 2: buyer2@example.com / password123")
    print("\nAdmin: admin@example.com / admin123")
    print("="*60)
    print("\nFeatures seeded:")
    print("✓ Seller verification (1 verified, 1 unverified)")
    print("✓ Reviews & ratings (4 reviews across 3 apps)")
    print("✓ Commission data (20% platform fee)")
    print("✓ Affiliate system (2 affiliates, 5 clicks, 1 conversion)")
    print("✓ Affiliate commission tracking ($4.00 earned)")
    print("="*60)
    print("\nDatabase seeding completed successfully!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
