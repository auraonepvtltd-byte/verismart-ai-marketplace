import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const categories = ['Chatbot', 'Marketing', 'Resume', 'Automation', 'Analytics', 'Content Creation', 'Customer Support'];

export default function CreateApp() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    demo_url: '',
    pricing_type: 'one-time',
    pricing_amount: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
      toast.error('Please login first');
      navigate('/auth');
      return;
    }

    try {
      const response = await axios.post(
        `${API}/seller/apps?seller_id=${user.id}`,
        {
          ...formData,
          pricing_amount: parseFloat(formData.pricing_amount)
        }
      );
      
      toast.success('App created successfully!');
      toast.info(`Trust Score: ${response.data.trust_score}/100`);
      navigate('/seller/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create app');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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
            data-testid="back-to-dashboard-btn"
            onClick={() => navigate('/seller/dashboard')}
            variant="outline"
            className="rounded-full border-slate-200 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
        </div>
      </nav>

      {/* Form */}
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Create New AI App</h1>
          <p className="text-slate-600 mb-8">Submit your app for trust verification</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="name">App Name *</Label>
              <Input
                id="name"
                data-testid="app-name-input"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Select value={formData.category} onValueChange={(value) => handleChange('category', value)} required>
                <SelectTrigger data-testid="category-select" className="rounded-lg border-slate-200">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                data-testid="description-input"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={6}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                placeholder="Provide a detailed description of your AI app (100+ characters recommended for better trust score)"
                required
              />
            </div>

            <div>
              <Label htmlFor="demo_url">Demo URL (Optional)</Label>
              <Input
                id="demo_url"
                data-testid="demo-url-input"
                type="url"
                value={formData.demo_url}
                onChange={(e) => handleChange('demo_url', e.target.value)}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                placeholder="https://"
              />
              <p className="text-sm text-slate-500 mt-1">Providing a demo increases your trust score</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="pricing_type">Pricing Type *</Label>
                <Select value={formData.pricing_type} onValueChange={(value) => handleChange('pricing_type', value)} required>
                  <SelectTrigger data-testid="pricing-type-select" className="rounded-lg border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one-time">One-time</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="pricing_amount">Price (USD) *</Label>
                <Input
                  id="pricing_amount"
                  data-testid="pricing-amount-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.pricing_amount}
                  onChange={(e) => handleChange('pricing_amount', e.target.value)}
                  className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
              </div>
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
              <h3 className="font-bold text-indigo-900 mb-2">Trust Score Tips</h3>
              <ul className="text-sm text-indigo-800 space-y-1">
                <li>• Write a detailed description (100+ characters)</li>
                <li>• Provide a demo URL</li>
                <li>• Use clear, professional language</li>
                <li>• Avoid exaggerated claims</li>
                <li>• Set realistic pricing</li>
              </ul>
            </div>

            <Button
              data-testid="submit-app-btn"
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-6 text-lg"
            >
              {loading ? 'Creating & Analyzing...' : 'Submit for Review'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}