import requests
import sys
import json
from datetime import datetime

class AIAppMarketTester:
    def __init__(self, base_url="https://verismart.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.user_data = {}
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            
            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True, details)
                    return True, response_data
                except:
                    self.log_test(name, True, details + " (No JSON response)")
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                self.log_test(name, False, details)
                return False, {}
                
        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_categories_endpoint(self):
        """Test categories endpoint"""
        success, data = self.run_test("Get Categories", "GET", "categories", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} categories: {', '.join(data[:3])}...")
        return success, data

    def test_signup_flow(self):
        """Test complete signup flow"""
        # Test seller signup
        seller_data = {
            "email": f"test_seller_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "role": "seller"
        }
        
        success, response = self.run_test(
            "Seller Signup", "POST", "auth/signup", 200, seller_data
        )
        
        if success:
            self.user_data['seller'] = {
                'email': seller_data['email'],
                'password': seller_data['password'],
                'otp': response.get('otp', '123456')
            }
            
            # Test OTP verification
            otp_success, otp_response = self.run_test(
                "OTP Verification", "POST", "auth/verify-otp", 200,
                {"email": seller_data['email'], "otp": self.user_data['seller']['otp']}
            )
            
            if otp_success:
                self.user_data['seller']['user_info'] = otp_response.get('user', {})
                print(f"   Seller ID: {self.user_data['seller']['user_info'].get('id')}")
        
        # Test buyer signup
        buyer_data = {
            "email": f"test_buyer_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "role": "buyer"
        }
        
        buyer_success, buyer_response = self.run_test(
            "Buyer Signup", "POST", "auth/signup", 200, buyer_data
        )
        
        if buyer_success:
            self.user_data['buyer'] = {
                'email': buyer_data['email'],
                'password': buyer_data['password'],
                'otp': buyer_response.get('otp', '123456')
            }
            
            # Test buyer OTP verification
            buyer_otp_success, buyer_otp_response = self.run_test(
                "Buyer OTP Verification", "POST", "auth/verify-otp", 200,
                {"email": buyer_data['email'], "otp": self.user_data['buyer']['otp']}
            )
            
            if buyer_otp_success:
                self.user_data['buyer']['user_info'] = buyer_otp_response.get('user', {})
                print(f"   Buyer ID: {self.user_data['buyer']['user_info'].get('id')}")
        
        return success and buyer_success

    def test_login_flow(self):
        """Test login functionality"""
        if 'seller' not in self.user_data:
            return False
            
        login_success, login_response = self.run_test(
            "Seller Login", "POST", "auth/login", 200,
            {
                "email": self.user_data['seller']['email'],
                "password": self.user_data['seller']['password']
            }
        )
        
        if login_success:
            print(f"   Logged in as: {login_response.get('user', {}).get('role')}")
        
        return login_success

    def test_app_creation(self):
        """Test app creation by seller"""
        if 'seller' not in self.user_data or 'user_info' not in self.user_data['seller']:
            return False
            
        seller_id = self.user_data['seller']['user_info']['id']
        
        # Test high-trust app
        high_trust_app = {
            "name": "AI Content Generator Pro",
            "category": "Content Creation",
            "description": "Advanced AI-powered content generation tool that helps businesses create high-quality marketing copy, blog posts, and social media content. Features include multi-language support, SEO optimization, and brand voice customization. Perfect for marketing teams and content creators.",
            "demo_url": "https://demo.example.com",
            "pricing_type": "monthly",
            "pricing_amount": 29.99
        }
        
        success, response = self.run_test(
            "Create High-Trust App", "POST", f"seller/apps?seller_id={seller_id}", 201, high_trust_app
        )
        
        if success:
            self.user_data['high_trust_app'] = response
            print(f"   Trust Score: {response.get('trust_score')}/100")
            print(f"   Risk Level: {response.get('risk_level')}")
        
        # Test low-trust app
        low_trust_app = {
            "name": "Amazing Money Maker",
            "category": "Marketing", 
            "description": "Best app ever! Make money fast with guaranteed income! Revolutionary groundbreaking amazing tool!",
            "pricing_type": "one-time",
            "pricing_amount": 9.99
        }
        
        low_success, low_response = self.run_test(
            "Create Low-Trust App", "POST", f"seller/apps?seller_id={seller_id}", 201, low_trust_app
        )
        
        if low_success:
            self.user_data['low_trust_app'] = low_response
            print(f"   Trust Score: {low_response.get('trust_score')}/100")
            print(f"   Risk Level: {low_response.get('risk_level')}")
        
        return success and low_success

    def test_marketplace_endpoints(self):
        """Test marketplace browsing endpoints"""
        # Test get all apps
        all_apps_success, all_apps = self.run_test("Get All Apps", "GET", "apps", 200)
        
        if all_apps_success:
            print(f"   Found {len(all_apps)} active apps")
        
        # Test category filtering
        filter_success, filtered_apps = self.run_test(
            "Filter Apps by Category", "GET", "apps", 200, params={"category": "Content Creation"}
        )
        
        if filter_success:
            print(f"   Found {len(filtered_apps)} Content Creation apps")
        
        # Test app detail
        if all_apps_success and len(all_apps) > 0:
            app_id = all_apps[0]['id']
            detail_success, app_detail = self.run_test(
                "Get App Detail", "GET", f"apps/{app_id}", 200
            )
            if detail_success:
                print(f"   App: {app_detail.get('name')} - Trust: {app_detail.get('trust_score')}")
        else:
            detail_success = False
        
        return all_apps_success and filter_success and detail_success

    def test_seller_dashboard(self):
        """Test seller dashboard endpoints"""
        if 'seller' not in self.user_data or 'user_info' not in self.user_data['seller']:
            return False
            
        seller_id = self.user_data['seller']['user_info']['id']
        
        success, seller_apps = self.run_test(
            "Get Seller Apps", "GET", f"seller/apps/{seller_id}", 200
        )
        
        if success:
            print(f"   Seller has {len(seller_apps)} apps")
            for app in seller_apps:
                print(f"     - {app.get('name')}: {app.get('trust_score')}/100 ({app.get('status')})")
        
        return success

    def test_purchase_flow(self):
        """Test purchase functionality"""
        if ('buyer' not in self.user_data or 'user_info' not in self.user_data['buyer'] or
            'high_trust_app' not in self.user_data):
            return False
            
        buyer_id = self.user_data['buyer']['user_info']['id']
        app_id = self.user_data['high_trust_app']['id']
        
        # Test purchase
        purchase_success, purchase_response = self.run_test(
            "Purchase App", "POST", "purchases", 201,
            {"app_id": app_id, "buyer_id": buyer_id}
        )
        
        if purchase_success:
            print(f"   Purchase ID: {purchase_response.get('id')}")
            print(f"   Amount: ${purchase_response.get('amount')}")
            self.user_data['purchase'] = purchase_response
        
        # Test get purchases
        purchases_success, purchases = self.run_test(
            "Get User Purchases", "GET", f"purchases/{buyer_id}", 200
        )
        
        if purchases_success:
            print(f"   User has {len(purchases)} purchases")
        
        return purchase_success and purchases_success

    def test_sample_data_exists(self):
        """Test if sample data exists in database"""
        success, apps = self.run_test("Check Sample Data", "GET", "apps", 200)
        
        if success:
            sample_apps = len(apps)
            print(f"   Found {sample_apps} sample apps in marketplace")
            
            if sample_apps >= 4:
                print("   ✅ Sample data appears to be loaded")
                return True
            else:
                print("   ⚠️  Expected at least 4 sample apps")
                return False
        
        return False

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting AI App Marketplace API Tests")
        print("=" * 50)
        
        # Basic connectivity
        print("\n📡 Testing Basic Connectivity")
        self.test_root_endpoint()
        self.test_categories_endpoint()
        
        # Sample data check
        print("\n📊 Checking Sample Data")
        self.test_sample_data_exists()
        
        # Authentication flow
        print("\n🔐 Testing Authentication Flow")
        self.test_signup_flow()
        self.test_login_flow()
        
        # App management
        print("\n📱 Testing App Management")
        self.test_app_creation()
        self.test_seller_dashboard()
        
        # Marketplace
        print("\n🛒 Testing Marketplace")
        self.test_marketplace_endpoints()
        
        # Purchase flow
        print("\n💳 Testing Purchase Flow")
        self.test_purchase_flow()
        
        # Results
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed")
            return 1

def main():
    tester = AIAppMarketTester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())