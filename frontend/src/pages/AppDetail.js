import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Shield, ArrowLeft, Calendar, DollarSign, ExternalLink } from 'lucide-react';
import TrustBadge from '@/components/TrustBadge';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AppDetail() {
  const { appId } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchAppDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId]);

  const fetchAppDetail = async () => {
    try {
      const response = await axios.get(`${API}/apps/${appId}`);
      setApp(response.data);
    } catch (error) {
      toast.error('Failed to load app details');
      navigate('/marketplace');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!user) {
      toast.error('Please login to purchase');
      navigate('/auth');
      return;
    }

    setPurchasing(true);
    try {
      await axios.post(`${API}/purchases`, {
        app_id: app.id,
        buyer_id: user.id
      });
      toast.success('Purchase successful! Payment processed (mock)');
      navigate('/my-purchases');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Purchase failed');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-600">Loading...</p>
      </div>
    );
  }

  if (!app) {
    return null;
  }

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

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[1fr_400px] gap-8">
          {/* Left Column - App Details */}
          <div>
            <div className="bg-white border border-slate-200 rounded-xl p-8 mb-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 text-sm font-medium rounded-full mb-3">
                    {app.category}
                  </span>
                  <h1 className="text-4xl font-bold text-slate-900">{app.name}</h1>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-600 mb-6">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(app.created_at).toLocaleDateString()}
                </div>
                <div className="flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  ${app.pricing_amount} {app.pricing_type === 'monthly' ? '/month' : 'one-time'}
                </div>
              </div>

              <div className="prose max-w-none">
                <h2 className="text-xl font-bold text-slate-900 mb-3">Description</h2>
                <p className="text-slate-700 leading-relaxed">{app.description}</p>
              </div>

              {app.demo_url && (
                <div className="mt-6">
                  <a
                    href={app.demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View Demo
                  </a>
                </div>
              )}
            </div>

            {/* Trust Explanation */}
            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">Trust Analysis</h2>
              <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
                <p className="text-slate-700 leading-relaxed">{app.ai_explanation}</p>
              </div>
            </div>
          </div>

          {/* Right Column - Purchase Card */}
          <div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 sticky top-6">
              <div className="mb-6">
                <TrustBadge score={app.trust_score} riskLevel={app.risk_level} size="large" />
              </div>

              <div className="mb-6">
                <div className="text-3xl font-bold text-slate-900 mb-1">
                  ${app.pricing_amount}
                </div>
                <div className="text-sm text-slate-600">
                  {app.pricing_type === 'monthly' ? 'Per month' : 'One-time payment'}
                </div>
              </div>

              <Button
                data-testid="purchase-app-btn"
                onClick={handlePurchase}
                disabled={purchasing}
                className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-6 text-lg"
              >
                {purchasing ? 'Processing...' : 'Purchase Now'}
              </Button>

              <p className="text-xs text-slate-500 text-center mt-4">
                Secure payment powered by Stripe (Mock)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}