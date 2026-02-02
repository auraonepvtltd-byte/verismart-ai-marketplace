import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, ArrowLeft, Users, DollarSign, ShoppingCart, TrendingUp, AlertTriangle, CheckCircle, XCircle, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AdminPanel() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Dashboard stats
  const [dashboardStats, setDashboardStats] = useState(null);
  
  // Seller management
  const [sellers, setSellers] = useState([]);
  
  // App management
  const [apps, setApps] = useState([]);
  
  // Purchase monitoring
  const [purchases, setPurchases] = useState([]);
  
  // Affiliate management
  const [affiliates, setAffiliates] = useState([]);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      if (parsedUser.role !== 'admin') {
        toast.error('Access denied: Admin only');
        navigate('/');
        return;
      }
      loadDashboard();
    } else {
      navigate('/auth');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user && user.role === 'admin') {
      switch (activeTab) {
        case 'dashboard':
          loadDashboard();
          break;
        case 'sellers':
          loadSellers();
          break;
        case 'apps':
          loadApps();
          break;
        case 'purchases':
          loadPurchases();
          break;
        case 'affiliates':
          loadAffiliates();
          break;
        default:
          break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/dashboard`);
      setDashboardStats(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const loadSellers = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/sellers`);
      setSellers(response.data);
    } catch (error) {
      toast.error('Failed to load sellers');
    } finally {
      setLoading(false);
    }
  };

  const loadApps = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/apps`);
      setApps(response.data);
    } catch (error) {
      toast.error('Failed to load apps');
    } finally {
      setLoading(false);
    }
  };

  const loadPurchases = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/purchases`);
      setPurchases(response.data);
    } catch (error) {
      toast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
  };

  const loadAffiliates = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/affiliates`);
      setAffiliates(response.data);
    } catch (error) {
      toast.error('Failed to load affiliates');
    } finally {
      setLoading(false);
    }
  };

  const handleSellerAction = async (sellerId, action) => {
    try {
      await axios.post(`${API}/admin/seller-action`, {
        seller_id: sellerId,
        action
      });
      toast.success(`Seller ${action}d successfully`);
      loadSellers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  const handleVerifySeller = async (sellerId, currentStatus) => {
    try {
      if (currentStatus) {
        await axios.post(`${API}/admin/unverify-seller/${sellerId}`);
        toast.success('Seller unverified');
      } else {
        await axios.post(`${API}/admin/verify-seller/${sellerId}`);
        toast.success('Seller verified');
      }
      loadSellers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  const handleAppAction = async (appId, action, riskLevel = null) => {
    try {
      await axios.post(`${API}/admin/app-action`, {
        app_id: appId,
        action,
        risk_level: riskLevel
      });
      toast.success('App updated successfully');
      loadApps();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  const handleAffiliateAction = async (userId, action) => {
    try {
      await axios.post(`${API}/admin/affiliate-action?user_id=${userId}&action=${action}`);
      toast.success(`Affiliate ${action}d`);
      loadAffiliates();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">Admin Panel</span>
          </div>
          <Button
            onClick={() => navigate('/')}
            variant="outline"
            className="rounded-full border-slate-200 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto">
          {[
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'sellers', label: 'Sellers' },
            { id: 'apps', label: 'Apps' },
            { id: 'purchases', label: 'Purchases' },
            { id: 'affiliates', label: 'Affiliates' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 rounded-full font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Loading...</p>
          </div>
        ) : (
          <>
            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && dashboardStats && (
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-6">Platform Overview</h2>
                
                <div className="grid md:grid-cols-4 gap-6 mb-8">
                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Users className="w-8 h-8 text-indigo-600" />
                      <div>
                        <div className="text-3xl font-bold text-slate-900">{dashboardStats.total_users}</div>
                        <div className="text-sm text-slate-600">Total Users</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <ShoppingCart className="w-8 h-8 text-emerald-600" />
                      <div>
                        <div className="text-3xl font-bold text-slate-900">{dashboardStats.total_purchases}</div>
                        <div className="text-sm text-slate-600">Total Purchases</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <DollarSign className="w-8 h-8 text-amber-600" />
                      <div>
                        <div className="text-3xl font-bold text-slate-900">${dashboardStats.total_revenue}</div>
                        <div className="text-sm text-slate-600">Total Revenue</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <TrendingUp className="w-8 h-8 text-indigo-600" />
                      <div>
                        <div className="text-3xl font-bold text-emerald-600">${dashboardStats.platform_revenue}</div>
                        <div className="text-sm text-slate-600">Platform Revenue</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="text-sm text-slate-600 mb-2">Sellers</div>
                    <div className="text-2xl font-bold text-slate-900 mb-1">{dashboardStats.total_sellers}</div>
                    <div className="text-sm text-slate-500">Active sellers on platform</div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="text-sm text-slate-600 mb-2">Affiliates</div>
                    <div className="text-2xl font-bold text-slate-900 mb-1">{dashboardStats.total_affiliates}</div>
                    <div className="text-sm text-slate-500">Active affiliate accounts</div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <div className="text-sm text-slate-600 mb-2">Apps</div>
                    <div className="text-2xl font-bold text-slate-900 mb-1">{dashboardStats.active_apps}/{dashboardStats.total_apps}</div>
                    <div className="text-sm text-slate-500">Active / Total</div>
                  </div>
                </div>
              </div>
            )}

            {/* Sellers Tab */}
            {activeTab === 'sellers' && (
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-6">Seller Management</h2>
                
                {sellers.length === 0 ? (
                  <p className="text-slate-600 text-center py-8">No sellers found</p>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Email</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Status</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Verified</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Affiliate</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sellers.map((seller) => (
                            <tr key={seller.id} className="border-b border-slate-200">
                              <td className="px-6 py-4 text-sm text-slate-900">{seller.email}</td>
                              <td className="px-6 py-4">
                                {seller.is_blocked ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 text-sm font-medium rounded-full">
                                    Blocked
                                  </span>
                                ) : seller.is_suspended ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 text-sm font-medium rounded-full">
                                    Suspended
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 text-sm font-medium rounded-full">
                                    Active
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                {seller.is_verified ? (
                                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                                ) : (
                                  <XCircle className="w-5 h-5 text-slate-400" />
                                )}
                              </td>
                              <td className="px-6 py-4">
                                {seller.is_affiliate ? (
                                  <span className="text-sm text-indigo-600 font-medium">{seller.affiliate_code}</span>
                                ) : (
                                  <span className="text-sm text-slate-400">No</span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex gap-2">
                                  <Button
                                    onClick={() => handleVerifySeller(seller.id, seller.is_verified)}
                                    variant="outline"
                                    size="sm"
                                    className="rounded-full"
                                  >
                                    {seller.is_verified ? 'Unverify' : 'Verify'}
                                  </Button>
                                  {!seller.is_blocked && !seller.is_suspended && (
                                    <>
                                      <Button
                                        onClick={() => handleSellerAction(seller.id, 'suspend')}
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                      >
                                        Suspend
                                      </Button>
                                      <Button
                                        onClick={() => handleSellerAction(seller.id, 'block')}
                                        variant="destructive"
                                        size="sm"
                                        className="rounded-full"
                                      >
                                        Block
                                      </Button>
                                    </>
                                  )}
                                  {(seller.is_blocked || seller.is_suspended) && (
                                    <Button
                                      onClick={() => handleSellerAction(seller.id, 'activate')}
                                      variant="default"
                                      size="sm"
                                      className="rounded-full bg-emerald-600 hover:bg-emerald-700"
                                    >
                                      Activate
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Apps Tab */}
            {activeTab === 'apps' && (
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-6">App Management</h2>
                
                {apps.length === 0 ? (
                  <p className="text-slate-600 text-center py-8">No apps found</p>
                ) : (
                  <div className="space-y-4">
                    {apps.map((app) => (
                      <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="text-xl font-bold text-slate-900">{app.name}</h3>
                              <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded-full">{app.category}</span>
                              {app.status === 'hidden' && (
                                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">Hidden</span>
                              )}
                            </div>
                            <p className="text-sm text-slate-600 mb-2">{app.description}</p>
                            <div className="flex items-center gap-4 text-sm text-slate-600">
                              <span>Trust Score: <strong className={
                                app.trust_score >= 70 ? 'text-emerald-600' : 
                                app.trust_score >= 30 ? 'text-amber-600' : 'text-red-600'
                              }>{app.trust_score}/100</strong></span>
                              <span>Risk: <strong>{app.risk_level}</strong></span>
                              <span>Price: <strong>${app.pricing_amount}</strong></span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 ml-4">
                            {app.status === 'active' ? (
                              <Button
                                onClick={() => handleAppAction(app.id, 'hide')}
                                variant="outline"
                                size="sm"
                                className="rounded-full flex items-center gap-1"
                              >
                                <EyeOff className="w-4 h-4" />
                                Hide
                              </Button>
                            ) : (
                              <Button
                                onClick={() => handleAppAction(app.id, 'show')}
                                variant="outline"
                                size="sm"
                                className="rounded-full flex items-center gap-1"
                              >
                                <Eye className="w-4 h-4" />
                                Show
                              </Button>
                            )}
                            <Select
                              value={app.risk_level}
                              onValueChange={(value) => handleAppAction(app.id, 'show', value)}
                            >
                              <SelectTrigger className="rounded-full text-xs h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Verified Safe">Verified Safe</SelectItem>
                                <SelectItem value="Medium Risk">Medium Risk</SelectItem>
                                <SelectItem value="High Risk">High Risk</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Purchases Tab */}
            {activeTab === 'purchases' && (
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-6">Purchase Monitoring</h2>
                
                {purchases.length === 0 ? (
                  <p className="text-slate-600 text-center py-8">No purchases found</p>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Date</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">App</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Buyer</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Seller</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Amount</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Platform</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Affiliate</th>
                            <th className="text-left px-4 py-3 font-medium text-slate-900">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {purchases.map((purchase) => (
                            <tr key={purchase.id} className="border-b border-slate-200">
                              <td className="px-4 py-3 text-slate-600">
                                {new Date(purchase.purchased_at).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3 text-slate-900">{purchase.app_name}</td>
                              <td className="px-4 py-3 text-slate-600">{purchase.buyer_email}</td>
                              <td className="px-4 py-3 text-slate-600">{purchase.seller_email}</td>
                              <td className="px-4 py-3 text-slate-900 font-medium">${purchase.gross_amount}</td>
                              <td className="px-4 py-3 text-emerald-600 font-medium">${purchase.platform_commission}</td>
                              <td className="px-4 py-3 text-indigo-600 font-medium">
                                {purchase.affiliate_commission > 0 ? `$${purchase.affiliate_commission}` : '-'}
                              </td>
                              <td className="px-4 py-3">
                                <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full">
                                  {purchase.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Affiliates Tab */}
            {activeTab === 'affiliates' && (
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-6">Affiliate Management</h2>
                
                {affiliates.length === 0 ? (
                  <p className="text-slate-600 text-center py-8">No affiliates found</p>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Email</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Code</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Clicks</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Sales</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Earned</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Balance</th>
                            <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {affiliates.map((affiliate) => (
                            <tr key={affiliate.id} className="border-b border-slate-200">
                              <td className="px-6 py-4 text-sm text-slate-900">{affiliate.email}</td>
                              <td className="px-6 py-4 text-sm text-indigo-600 font-mono">{affiliate.affiliate_code}</td>
                              <td className="px-6 py-4 text-sm text-slate-900">{affiliate.total_clicks}</td>
                              <td className="px-6 py-4 text-sm text-slate-900">{affiliate.total_sales}</td>
                              <td className="px-6 py-4 text-sm text-emerald-600 font-medium">${affiliate.total_commission}</td>
                              <td className="px-6 py-4 text-sm text-slate-900 font-medium">${affiliate.affiliate_balance}</td>
                              <td className="px-6 py-4">
                                <Button
                                  onClick={() => handleAffiliateAction(affiliate.id, affiliate.is_affiliate ? 'disable' : 'enable')}
                                  variant={affiliate.is_affiliate ? 'destructive' : 'default'}
                                  size="sm"
                                  className="rounded-full"
                                >
                                  {affiliate.is_affiliate ? 'Disable' : 'Enable'}
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AdminPanel;
