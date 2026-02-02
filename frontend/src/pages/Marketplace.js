import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, LogOut, ShoppingBag } from 'lucide-react';
import TrustBadge from '@/components/TrustBadge';
import AppCard from '@/components/AppCard';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Marketplace() {
  const navigate = useNavigate();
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
    fetchCategories();
    fetchApps();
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

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
    toast.success('Logged out successfully');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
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

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Browse AI Apps</h1>
          <p className="text-lg text-slate-600">Discover verified AI tools for your business</p>
        </div>

        {/* Filter */}
        <div className="mb-8">
          <Label className="text-sm font-medium text-slate-700 mb-2 block">Filter by Category</Label>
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

        {/* Apps Grid */}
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

const Label = ({ children, className }) => (
  <label className={className}>{children}</label>
);