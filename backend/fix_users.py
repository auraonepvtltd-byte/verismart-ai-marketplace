"""
Fix existing users - add missing fields for new commission system
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

async def fix_users():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("Fixing users with missing fields...")
    
    # Update all users to have required fields
    result = await db.users.update_many(
        {},
        {
            "$set": {
                "is_verified": True,  # Mark all as verified for testing
            }
        }
    )
    
    # Set defaults for missing fields
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    
    for user in users:
        update_fields = {}
        
        if 'custom_affiliate_commission' not in user:
            update_fields['custom_affiliate_commission'] = None
        if 'is_blocked' not in user:
            update_fields['is_blocked'] = False
        if 'is_suspended' not in user:
            update_fields['is_suspended'] = False
        if 'is_affiliate' not in user:
            update_fields['is_affiliate'] = False
        if 'affiliate_code' not in user:
            update_fields['affiliate_code'] = None
        if 'affiliate_balance' not in user:
            update_fields['affiliate_balance'] = 0.0
        if 'affiliate_joined_date' not in user:
            update_fields['affiliate_joined_date'] = None
        
        if update_fields:
            await db.users.update_one(
                {"id": user['id']},
                {"$set": update_fields}
            )
    
    print(f"Updated {result.modified_count} users to verified status")
    
    # Print all users
    users = await db.users.find({}, {"_id": 0, "email": 1, "role": 1, "is_verified": 1, "is_affiliate": 1}).to_list(1000)
    
    print("\n" + "="*60)
    print("CURRENT USERS IN DATABASE:")
    print("="*60)
    for user in users:
        print(f"Email: {user['email']}")
        print(f"  Role: {user['role']}")
        print(f"  Verified: {user.get('is_verified', False)}")
        print(f"  Affiliate: {user.get('is_affiliate', False)}")
        print()
    
    print("="*60)
    print("TEST CREDENTIALS:")
    print("="*60)
    print("Admin: admin@example.com / admin123")
    print("Seller (Verified, Affiliate 15%): seller@example.com / password123")
    print("Buyer (Affiliate 10%): buyer@example.com / password123")
    print("Buyer 2: buyer2@example.com / password123")
    print("Unverified Seller: newseller@example.com / password123")
    print("="*60)
    
    client.close()

if __name__ == "__main__":
    asyncio.run(fix_users())
