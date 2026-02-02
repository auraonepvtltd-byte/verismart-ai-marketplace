import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Shield, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AdminPanel() {
  const navigate = useNavigate();
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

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
      fetchSellers();
    } else {
      navigate('/auth');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSellers = async () => {
    try {
      const response = await axios.get(`${API}/admin/sellers`);
      setSellers(response.data);
    } catch (error) {
      toast.error('Failed to load sellers');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (sellerId, currentStatus) => {
    try {
      if (currentStatus) {
        await axios.post(`${API}/admin/unverify-seller/${sellerId}`);
        toast.success('Seller unverified');
      } else {
        await axios.post(`${API}/admin/verify-seller/${sellerId}`);
        toast.success('Seller verified successfully');
      }
      fetchSellers();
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
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Seller Verification</h1>
          <p className="text-lg text-slate-600">Manage seller verification status</p>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Loading sellers...</p>
          </div>
        ) : sellers.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-600">No sellers found</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Email</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Account Created</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Status</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-slate-900">Action</th>
                </tr>
              </thead>
              <tbody>
                {sellers.map((seller) => (
                  <tr key={seller.id} className="border-b border-slate-200 hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm text-slate-900">{seller.email}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(seller.account_created_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      {seller.is_verified ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 text-sm font-medium rounded-full">
                          <CheckCircle className="w-4 h-4" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-600 text-sm font-medium rounded-full">
                          <XCircle className="w-4 h-4" />
                          Unverified
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Button
                        data-testid={`verify-seller-${seller.id}`}
                        onClick={() => handleVerify(seller.id, seller.is_verified)}
                        variant={seller.is_verified ? 'outline' : 'default'}
                        className="rounded-full"
                        size="sm"
                      >
                        {seller.is_verified ? 'Unverify' : 'Verify'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPanel;