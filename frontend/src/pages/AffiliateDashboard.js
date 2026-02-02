import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Shield, ArrowLeft, Copy, TrendingUp, MousePointer, ShoppingCart, DollarSign, Check } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AffiliateDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [referralLink, setReferralLink] = useState('');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      
      if (!parsedUser.is_affiliate) {
        toast.error('Not an affiliate');
        navigate('/');
        return;
      }
      
      const link = `${window.location.origin}/marketplace?ref=${parsedUser.affiliate_code}`;
      setReferralLink(link);
      
      fetchAffiliateStats(parsedUser.id);
      fetchAffiliatePurchases(parsedUser.id);
    } else {
      navigate('/auth');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAffiliateStats = async (userId) => {
    try {
      const response = await axios.get(`${API}/affiliate/stats/${userId}`);
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  const fetchAffiliatePurchases = async (userId) => {
    try {
      const response = await axios.get(`${API}/affiliate/purchases/${userId}`);
      setPurchases(response.data);
    } catch (error) {
      console.error('Failed to load purchases:', error);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success('Referral link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">Affiliate Dashboard</span>
          </div>
          <Button
            onClick={() => navigate('/marketplace')}
            variant="outline"
            className="rounded-full border-slate-200 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Marketplace
          </Button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Your Affiliate Program</h1>
          <p className="text-lg text-slate-600">Earn 10% commission on every sale you refer</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-8 mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Your Referral Link</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={referralLink}
              readOnly
              className="flex-1 px-4 py-3 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-mono text-sm"
            />
            <Button
              data-testid="copy-referral-link-btn"
              onClick={copyToClipboard}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
          <p className="text-sm text-slate-600 mt-3">
            Share this link and earn 10% commission on every purchase made through it (30-day cookie)
          </p>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Loading stats...</p>
          </div>
        ) : stats && (
          <>
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                    <MousePointer className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{stats.total_clicks}</div>
                    <div className="text-sm text-slate-600">Total Clicks</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{stats.conversion_rate}%</div>
                    <div className="text-sm text-slate-600">Conversion Rate</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{stats.total_sales}</div>
                    <div className="text-sm text-slate-600">Total Sales</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-emerald-600">${stats.pending_balance}</div>
                    <div className="text-sm text-slate-600">Balance</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-8 mb-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-6">Commission Summary</h2>
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <div className="text-sm text-slate-600 mb-1">Total Earned</div>
                  <div className="text-3xl font-bold text-slate-900">${stats.total_commission}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Pending Balance</div>
                  <div className="text-3xl font-bold text-emerald-600">${stats.pending_balance}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Commission Rate</div>
                  <div className="text-3xl font-bold text-indigo-600">10%</div>
                </div>
              </div>
              <div className="mt-6 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
                <p className="text-sm text-indigo-800">
                  <strong>How it works:</strong> You earn 10% commission on every sale made through your referral link. 
                  Commissions are automatically credited to your account balance. The seller receives 80% and the platform keeps 10%.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-6">Referred Purchases</h2>
              {purchases.length === 0 ? (
                <p className="text-slate-600 text-center py-8">No referrals yet. Start sharing your link!</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-slate-200">
                      <tr>
                        <th className="text-left py-3 text-sm font-medium text-slate-900">Date</th>
                        <th className="text-left py-3 text-sm font-medium text-slate-900">App</th>
                        <th className="text-left py-3 text-sm font-medium text-slate-900">Buyer</th>
                        <th className="text-left py-3 text-sm font-medium text-slate-900">Sale Amount</th>
                        <th className="text-left py-3 text-sm font-medium text-slate-900">Your Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchases.map((purchase) => (
                        <tr key={purchase.id} className="border-b border-slate-200">
                          <td className="py-4 text-sm text-slate-600">
                            {new Date(purchase.purchased_at).toLocaleDateString()}
                          </td>
                          <td className="py-4 text-sm text-slate-900">{purchase.app_name}</td>
                          <td className="py-4 text-sm text-slate-600">{purchase.buyer_email}</td>
                          <td className="py-4 text-sm text-slate-900 font-medium">${purchase.gross_amount}</td>
                          <td className="py-4 text-sm text-emerald-600 font-bold">
                            ${purchase.affiliate_commission}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AffiliateDashboard;