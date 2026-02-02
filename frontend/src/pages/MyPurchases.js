import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Shield, ArrowLeft, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function MyPurchases() {
  const navigate = useNavigate();
  const [purchases, setPurchases] = useState([]);
  const [apps, setApps] = useState({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      fetchPurchases(parsedUser.id);
    } else {
      navigate('/auth');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPurchases = async (buyerId) => {
    try {
      const response = await axios.get(`${API}/purchases/${buyerId}`);
      setPurchases(response.data);

      // Fetch app details for each purchase
      const appDetails = {};
      for (const purchase of response.data) {
        try {
          const appResponse = await axios.get(`${API}/apps/${purchase.app_id}`);
          appDetails[purchase.app_id] = appResponse.data;
        } catch (error) {
          console.error(`Failed to fetch app ${purchase.app_id}:`, error);
        }
      }
      setApps(appDetails);
    } catch (error) {
      toast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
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
          <Button
            data-testid="back-to-marketplace-btn"
            onClick={() => navigate('/marketplace')}
            variant="outline"
            className="rounded-full border-slate-200 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Marketplace
          </Button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center gap-3 mb-8">
          <ShoppingBag className="w-10 h-10 text-indigo-600" />
          <div>
            <h1 className="text-4xl font-bold text-slate-900">My Purchases</h1>
            <p className="text-lg text-slate-600">View your purchased AI apps</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Loading purchases...</p>
          </div>
        ) : purchases.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 rounded-xl">
            <ShoppingBag className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-600 mb-4">You haven't made any purchases yet</p>
            <Button
              data-testid="browse-apps-btn"
              onClick={() => navigate('/marketplace')}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Browse Apps
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {purchases.map((purchase) => {
              const app = apps[purchase.app_id];
              if (!app) return null;

              return (
                <div
                  key={purchase.id}
                  data-testid={`purchase-${purchase.id}`}
                  className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">
                          {app.category}
                        </span>
                        <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                          {purchase.status}
                        </span>
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">{app.name}</h3>
                      <p className="text-slate-600 mb-4">{app.description}</p>
                      <div className="flex items-center gap-6 text-sm text-slate-600">
                        <div>
                          <span className="font-medium">Purchased:</span>{' '}
                          {new Date(purchase.purchased_at).toLocaleDateString()}
                        </div>
                        <div>
                          <span className="font-medium">Amount:</span> ${purchase.amount}
                        </div>
                      </div>
                    </div>
                    <Button
                      data-testid={`view-app-${purchase.id}-btn`}
                      onClick={() => navigate(`/app/${app.id}`)}
                      className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      View App
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}