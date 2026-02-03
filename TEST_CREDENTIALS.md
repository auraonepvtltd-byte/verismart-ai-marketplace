# AI APP MARKETPLACE - TEST CREDENTIALS

## ✅ ALL ACCOUNTS ARE VERIFIED AND READY TO USE

### 🔐 LOGIN TYPE: Password-Based (No OTP Required for Testing)

All seeded accounts bypass OTP verification for easy testing.
Admin accounts always skip email verification.

---

## 👤 TEST ACCOUNTS

### 1️⃣ ADMIN ACCOUNT
**Email:** `admin@example.com`  
**Password:** `admin123`  
**Role:** Admin  
**Access:** Full platform control  
**Features:**
- Dashboard with platform stats
- Seller management (verify/block/suspend)
- App management (approve/reject/hide)
- Purchase monitoring with commission breakdown
- Affiliate management
- Commission controls (global/per-affiliate/per-app)

**Direct Access:** Login → Redirects to `/admin`

---

### 2️⃣ VERIFIED SELLER (WITH AFFILIATE)
**Email:** `seller@example.com`  
**Password:** `password123`  
**Role:** Seller  
**Affiliate Status:** ✅ Yes (Code: SELL2024)  
**Custom Commission:** 15% (overrides global 10%)  
**Balance:** $15.99  
**Features:**
- Seller dashboard with app management
- Create new app listings
- View earnings breakdown
- Affiliate dashboard with referral links
- Custom commission rate display

**Direct Access:** Login → Redirects to `/seller/dashboard`

---

### 3️⃣ BUYER (WITH AFFILIATE)
**Email:** `buyer@example.com`  
**Password:** `password123`  
**Role:** Buyer  
**Affiliate Status:** ✅ Yes (Code: BUY2024X)  
**Custom Commission:** None (uses global 10%)  
**Balance:** $4.00  
**Features:**
- Browse and purchase apps
- Leave reviews on purchased apps
- Affiliate dashboard
- View purchase history
- Generate referral links

**Direct Access:** Login → Redirects to `/marketplace`

---

### 4️⃣ REGULAR BUYER (NON-AFFILIATE)
**Email:** `buyer2@example.com`  
**Password:** `password123`  
**Role:** Buyer  
**Affiliate Status:** ❌ No  
**Features:**
- Browse and purchase apps
- Leave reviews
- View purchase history
- Can become affiliate via "Become an Affiliate" button

**Direct Access:** Login → Redirects to `/marketplace`

---

### 5️⃣ UNVERIFIED SELLER
**Email:** `newseller@example.com`  
**Password:** `password123`  
**Role:** Seller  
**Verified:** ✅ Yes (for testing, all accounts verified)  
**Affiliate Status:** ❌ No  
**Features:**
- Create app listings (will show "Unverified" status)
- Lower trust scores on apps
- Can be verified by admin

---

## 🎯 QUICK ACCESS URLS

- **Landing Page:** `http://localhost:3000/`
- **Login/Signup:** `http://localhost:3000/auth`
- **Marketplace:** `http://localhost:3000/marketplace`
- **Admin Panel:** `http://localhost:3000/admin`
- **Affiliate Dashboard:** `http://localhost:3000/affiliate`
- **Seller Dashboard:** `http://localhost:3000/seller/dashboard`

---

## 💰 COMMISSION STRUCTURE (Current Setup)

### Global Default
- **Rate:** 10% (can be changed by admin)

### Custom Rates
- **Seller (seller@example.com):** 15%
- **SmartChat Pro App:** 12%
- **All others:** Use global 10%

### Commission Priority
1. App-specific rate (highest)
2. Affiliate-specific rate
3. Global default rate (fallback)

---

## 🧪 TESTING WORKFLOWS

### Test Admin Panel
1. Login as `admin@example.com / admin123`
2. View dashboard stats
3. Go to Sellers tab → Verify/block sellers
4. Go to Apps tab → Hide/show apps
5. Go to Purchases tab → View commission breakdown
6. Go to Affiliates tab → View performance

### Test Seller Flow
1. Login as `seller@example.com / password123`
2. View seller dashboard
3. Click "Create New App"
4. Fill form and submit
5. View trust score and status

### Test Affiliate Flow
1. Login as `buyer@example.com / password123`
2. Go to marketplace
3. Click "Affiliate Dashboard"
4. View products with commission rates
5. Copy referral link
6. Open in new browser and make purchase

### Test Purchase with Commission
1. Logout and login as `buyer2@example.com`
2. Browse marketplace
3. Click on SmartChat Pro (12% commission)
4. Click purchase
5. Admin can view commission breakdown

---

## 🔧 TROUBLESHOOTING

### Login Shows "Invalid Credentials"
- **Check:** Email spelling (case-sensitive)
- **Check:** Password is exact (no spaces)
- **Solution:** Copy-paste credentials from above

### Login Shows "Email Not Verified"
- **Solution:** All seeded accounts are pre-verified
- **Check:** You're not trying to login with a new account
- **Fix:** Run `/app/backend/fix_users.py` to verify all users

### Backend Logs
```bash
tail -f /var/log/supervisor/backend.err.log
tail -f /var/log/supervisor/backend.out.log
```

### Re-seed Database
```bash
cd /app/backend
python seed_data.py
python fix_users.py  # Ensure all verified
```

---

## 📧 EMAIL OTP (For New Signups)

If you create a **new account** (not using seeded credentials):
- OTP will be sent via Resend
- **Test mode limitation:** Only sends to `auraonepvtltd@gmail.com`
- **For testing:** Use seeded accounts above (no OTP needed)

---

## ✅ VERIFICATION STATUS

All accounts listed above are:
- ✅ Email verified
- ✅ Password-based login enabled
- ✅ Ready for immediate testing
- ✅ No OTP required

---

**Last Updated:** 2026-02-02  
**Database:** Seeded with 5 users, 4 apps, 4 purchases, 4 reviews, 5 affiliate clicks
