# AI App Market - MVP

A trust-focused marketplace for buying and selling AI-powered applications. Every app is verified with an automated Trust & Verification Score system.

## 🎯 Core Features

### For Buyers
- **Browse Verified AI Apps**: Explore curated AI tools across multiple categories
- **Trust Score System**: Every app displays a 0-100 trust score with risk level
- **AI-Powered Explanations**: Get detailed insights on why apps are trustworthy or risky
- **Secure Purchasing**: Mock Stripe integration for safe transactions
- **Purchase History**: Track all your acquired apps

### For Sellers
- **Easy App Submission**: Simple form to list your AI apps
- **Automated Trust Analysis**: Instant trust score calculation upon submission
- **Dashboard**: Manage all your listings in one place
- **Performance Metrics**: See how your apps perform in trust verification

### Trust Score Engine

Apps are automatically scored (0-100) based on:
- ✅ **Description completeness** (+10 points)
- ✅ **Demo URL provided** (+10 points)
- ✅ **Seller account age** (+10 points if >30 days)
- ✅ **No spam keywords** (+10 points)
- ✅ **Clear pricing** (+10 points)
- ❌ **Vague claims** (-20 points)
- ❌ **"Guaranteed income" language** (-30 points)

**Risk Levels:**
- 🟢 **Verified Safe** (70-100): Highest quality, fully vetted
- 🟡 **Medium Risk** (30-69): Proceed with caution
- 🔴 **High Risk** (0-29): Automatically hidden from marketplace

---

## 🛠️ Tech Stack

- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **AI Integration**: OpenAI GPT-5.2 (via Emergent LLM Key)
- **Authentication**: Email + OTP (Mock implementation)
- **Payments**: Stripe (Mock implementation)

---

## 🚀 How to Run

### Prerequisites
The application is already running in the container environment.

### Accessing the Application
- **Frontend**: Navigate to your deployment URL
- **Backend API**: `{DEPLOYMENT_URL}/api`

### Sample Login Credentials
After running the seed script (see below), you can use:
- **Seller Account**: `seller@example.com` / `password123`
- **Buyer Account**: `buyer@example.com` / `password123`

### Seeding Sample Data
```bash
cd /app/backend
python seed_data.py
```

This will create:
- 3 sample users (2 sellers, 1 buyer)
- 4 sample AI apps with varying trust scores
- Sample data to explore all features

---

## 📁 Project Structure

```
/app/
├── backend/
│   ├── server.py           # Main FastAPI application
│   ├── seed_data.py        # Database seeding script
│   ├── requirements.txt    # Python dependencies
│   └── .env               # Environment variables
├── frontend/
│   ├── src/
│   │   ├── pages/         # React page components
│   │   │   ├── Landing.js
│   │   │   ├── Auth.js
│   │   │   ├── Marketplace.js
│   │   │   ├── AppDetail.js
│   │   │   ├── SellerDashboard.js
│   │   │   ├── CreateApp.js
│   │   │   └── MyPurchases.js
│   │   ├── components/    # Reusable components
│   │   │   ├── TrustBadge.js
│   │   │   └── AppCard.js
│   │   ├── App.js
│   │   └── index.css
│   ├── package.json
│   └── .env
└── README.md
```

---

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/verify-otp` - OTP verification (mock)
- `POST /api/auth/login` - User login

### Seller Routes
- `POST /api/seller/apps` - Create new app listing
- `GET /api/seller/apps/{seller_id}` - Get seller's apps

### Buyer Routes
- `GET /api/apps` - Browse all active apps
- `GET /api/apps?category={category}` - Filter by category
- `GET /api/apps/{app_id}` - Get app details
- `GET /api/categories` - Get all categories

### Purchases
- `POST /api/purchases` - Purchase an app
- `GET /api/purchases/{buyer_id}` - Get user's purchases

---

## 🎨 Design System

**Typography:**
- Headings: Plus Jakarta Sans (bold, tight tracking)
- Body: Inter (clean, readable)

**Color Palette:**
- Primary: Indigo (#4F46E5)
- Secondary: Slate (#0F172A)
- Success: Emerald (Verified Safe)
- Warning: Amber (Medium Risk)
- Danger: Red (High Risk)

**UI Principles:**
- Clean, professional SaaS aesthetic
- Trust-focused design with prominent badges
- Clear visual hierarchy
- Smooth transitions and hover effects

---

## 📊 Database Schema

### Users Collection
```javascript
{
  id: String,
  email: String,
  password_hash: String,
  role: String, // "buyer" or "seller"
  account_created_date: DateTime
}
```

### AI Apps Collection
```javascript
{
  id: String,
  seller_id: String,
  name: String,
  category: String,
  description: String,
  demo_url: String (optional),
  pricing_type: String, // "one-time" or "monthly"
  pricing_amount: Float,
  trust_score: Integer,
  risk_level: String,
  ai_explanation: String,
  status: String, // "active" or "hidden"
  created_at: DateTime
}
```

### Purchases Collection
```javascript
{
  id: String,
  buyer_id: String,
  app_id: String,
  amount: Float,
  status: String,
  purchased_at: DateTime
}
```

---

## 🔮 How to Extend

### Adding New Trust Score Rules
Edit the `calculate_trust_score()` function in `/app/backend/server.py`:
```python
def calculate_trust_score(app: AIAppCreate, seller_account_age_days: int):
    # Add your custom scoring logic here
    score = 0
    # ... existing rules ...
    
    # Example: Add bonus for video demo
    if 'youtube.com' in app.demo_url:
        score += 5
    
    return score, risk_level
```

### Adding New Categories
Update the categories list in `/app/backend/server.py`:
```python
@api_router.get("/categories")
async def get_categories():
    return ["Chatbot", "Marketing", "Your New Category", ...]
```

### Integrating Real Stripe Payments
1. Get Stripe API keys from stripe.com
2. Add to `.env`: `STRIPE_SECRET_KEY=sk_test_...`
3. Replace mock payment in `create_purchase()` endpoint
4. Add Stripe SDK: `pip install stripe`

### Adding Email Verification
1. Choose email service (SendGrid, Resend)
2. Replace mock OTP in `signup()` endpoint
3. Send actual emails with verification codes

---

## 🔒 Security Notes

**Current MVP Limitations:**
- OTP verification is mocked (logs to console)
- Stripe payments are mocked
- No JWT tokens (stateless auth recommended for production)
- Passwords hashed with bcrypt (production-ready)

**Production Recommendations:**
- Implement real OTP via SendGrid/Twilio
- Add JWT authentication with refresh tokens
- Enable Stripe webhooks for payment verification
- Add rate limiting on API endpoints
- Implement HTTPS-only cookies
- Add CSRF protection
- Set up database backups

---

## 🎯 Future Enhancements

1. **Advanced Trust Metrics**
   - Code quality analysis
   - User reviews and ratings
   - Historical performance data
   - External security audits

2. **Seller Features**
   - Analytics dashboard
   - Revenue tracking
   - Customer messaging
   - App updates management

3. **Buyer Features**
   - Saved favorites
   - Comparison tool
   - Refund requests
   - App recommendations

4. **Platform Features**
   - Admin moderation panel
   - Dispute resolution
   - Featured listings
   - Affiliate program

---

## 📝 License & Usage

This is an MVP built for demonstration and validation purposes.

---

## 🤝 Support

For issues or questions:
1. Check console logs for mock OTP codes
2. Verify MongoDB connection
3. Ensure environment variables are set correctly
4. Review API responses in browser DevTools

---

**Built with trust and transparency in mind** 🛡️
