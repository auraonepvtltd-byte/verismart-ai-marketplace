import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Shield, Plus, LogOut, Store } from 'lucide-react';
import AppCard from '@/components/AppCard';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function SellerDashboard() {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      fetchSellerApps(parsedUser.id);
      fetchEarnings(parsedUser.id);
    } else {
      navigate('/auth');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSellerApps = async (sellerId) => {
    try {
      const response = await axios.get(`${API}/seller/apps/${sellerId}`);
      setApps(response.data);
    } catch (error) {
      toast.error('Failed to load your apps');
    } finally {
      setLoading(false);
    }
  };

  const fetchEarnings = async (sellerId) => {
    try {
      const response = await axios.get(`${API}/seller/earnings/${sellerId}`);
      setEarnings(response.data);
    } catch (error) {
      console.error('Failed to load earnings:', error);
    }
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
            <Button
              data-testid="nav-browse-apps-btn"
              onClick={() => navigate('/marketplace')}
              variant="outline"
              className="rounded-full border-slate-200 flex items-center gap-2"
            >
              <Store className="w-4 h-4" />
              Browse Apps
            </Button>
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
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Seller Dashboard</h1>
            <p className="text-lg text-slate-600">Manage your AI app listings</p>
          </div>
          <Button
            data-testid="create-new-app-btn"
            onClick={() => navigate('/seller/create')}
            className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-6 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create New App
          </Button>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="text-3xl font-bold text-slate-900 mb-1">{apps.length}</div>
            <div className="text-sm text-slate-600">Total Apps</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="text-3xl font-bold text-emerald-600 mb-1">
              {apps.filter(app => app.risk_level === 'Verified Safe').length}
            </div>
            <div className="text-sm text-slate-600">Verified Safe</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="text-3xl font-bold text-slate-900 mb-1">
              {apps.filter(app => app.status === 'active').length}
            </div>
            <div className="text-sm text-slate-600">Active Listings</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="text-3xl font-bold text-indigo-600 mb-1">
              {user?.is_verified ? 'Verified' : 'Unverified'}
            </div>
            <div className="text-sm text-slate-600">Account Status</div>
          </div>
        </div>

        {/* Earnings Summary */}
        {earnings && (
          <div className="bg-white border border-slate-200 rounded-xl p-8 mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Earnings Summary</h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div>
                <div className="text-sm text-slate-600 mb-1">Total Sales</div>
                <div className="text-2xl font-bold text-slate-900">{earnings.total_sales}</div>
              </div>
              <div>
                <div className="text-sm text-slate-600 mb-1">Gross Revenue</div>
                <div className="text-2xl font-bold text-slate-900">${earnings.total_gross_revenue}</div>
              </div>
              <div>
                <div className="text-sm text-slate-600 mb-1">Platform Commission (20%)</div>
                <div className="text-2xl font-bold text-amber-600">-${earnings.total_commission}</div>
              </div>
              <div>
                <div className="text-sm text-slate-600 mb-1">Net Earnings</div>
                <div className="text-2xl font-bold text-emerald-600">${earnings.total_net_earnings}</div>
              </div>
            </div>
            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <strong>Note:</strong> Platform charges a {(earnings.commission_rate * 100).toFixed(0)}% commission on all sales. 
                This covers payment processing, trust verification, and platform maintenance.
              </p>
            </div>
          </div>
        )}

        {/* Apps Grid */}
        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Loading your apps...</p>
          </div>
        ) : apps.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 rounded-xl">
            <Store className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-600 mb-4">You haven't created any apps yet</p>
            <Button
              data-testid="create-first-app-btn"
              onClick={() => navigate('/seller/create')}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Create Your First App
            </Button>
          </div>
        ) : (
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Your Apps</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {apps.map((app) => (
                <div key={app.id}>
                  <AppCard app={app} onClick={() => navigate(`/app/${app.id}`)} />
                  {app.status === 'hidden' && (
                    <div className="mt-2 text-sm text-red-600 font-medium">
                      Hidden (Trust score below 30)
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}