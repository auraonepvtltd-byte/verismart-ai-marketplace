import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, LogOut, ShoppingBag, TrendingUp } from 'lucide-react';
import AppCard from '@/components/AppCard';
import { toast } from 'sonner';
import { setAffiliateCode, trackAffiliateClick } from '@/utils/affiliate';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Marketplace() {
  const navigate = useNavigate();
  const location = useLocation();
  const [apps, setApps] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    
    // Check for affiliate code in URL
    const params = new URLSearchParams(location.search);
    const refCode = params.get('ref');
    if (refCode) {
      setAffiliateCode(refCode);
      trackAffiliateClick(refCode, BACKEND_URL).catch(err => {
        console.error('Failed to track affiliate click:', err);
      });
      // Remove ref from URL for clean UX
      navigate('/marketplace', { replace: true });
    }
    
    fetchCategories();
    fetchApps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(['all', ...response.data]);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchApps = async (category = null) => {
    setLoading(true);
    try {
      const url = category && category !== 'all' ? `${API}/apps?category=${category}` : `${API}/apps`;
      const response = await axios.get(url);
      setApps(response.data);
    } catch (error) {
      toast.error('Failed to load apps');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    fetchApps(value === 'all' ? null : value);
  };

  const handleBecomeAffiliate = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/users/become-affiliate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Update user data
      const updatedUser = { ...user, is_affiliate: true };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      toast.success('You are now an affiliate! Welcome to the program.');
    } catch (error) {
      toast.error('Failed to become affiliate. Please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
    toast.success('Logged out successfully');
  };

  const handleBecomeAffiliate = async () => {
    if (!user) return;
    
    try {
      const response = await axios.post(`${API}/affiliate/join?user_id=${user.id}`);
      toast.success(response.data.message);
      
      // Update user in localStorage
      const updatedUser = {
        ...user,
        is_affiliate: true,
        affiliate_code: response.data.affiliate_code
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      navigate('/affiliate');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to join affiliate program');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">AI App Market</span>
          </div>
          <div className="flex items-center gap-4">
            {user && user.role === 'seller' && (
              <Button
                data-testid="nav-seller-dashboard-btn"
                onClick={() => navigate('/seller/dashboard')}
                variant="outline"
                className="rounded-full border-slate-200"
              >
                Seller Dashboard
              </Button>
            )}
            {user && user.is_affiliate && (
              <Button
                data-testid="nav-affiliate-dashboard-btn"
                onClick={() => navigate('/affiliate')}
                variant="outline"
                className="rounded-full border-slate-200 flex items-center gap-2"
              >
                <TrendingUp className="w-4 h-4" />
                Affiliate Dashboard
              </Button>
            )}
            {user && !user.is_affiliate && (
              <Button
                data-testid="become-affiliate-btn"
                onClick={handleBecomeAffiliate}
                className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2"
              >
                <TrendingUp className="w-4 h-4" />
                Become an Affiliate
              </Button>
            )}
            {user && (
              <Button
                data-testid="nav-my-purchases-btn"
                onClick={() => navigate('/my-purchases')}
                variant="outline"
                className="rounded-full border-slate-200 flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                My Purchases
              </Button>
            )}
            <Button
              data-testid="nav-logout-btn"
              onClick={handleLogout}
              variant="ghost"
              className="flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Browse AI Apps</h1>
          <p className="text-lg text-slate-600">Discover verified AI tools for your business</p>
        </div>

        <div className="mb-8">
          <label className="text-sm font-medium text-slate-700 mb-2 block">Filter by Category</label>
          <Select value={selectedCategory} onValueChange={handleCategoryChange}>
            <SelectTrigger data-testid="category-filter" className="w-64 rounded-lg border-slate-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Loading apps...</p>
          </div>
        ) : apps.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-600">No apps found in this category</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {apps.map((app) => (
              <AppCard key={app.id} app={app} onClick={() => navigate(`/app/${app.id}`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Marketplace;
