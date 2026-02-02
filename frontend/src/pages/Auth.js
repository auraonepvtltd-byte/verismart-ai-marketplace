import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Shield, ArrowLeft } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Auth() {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('buyer');
  const [otp, setOtp] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/signup`, {
        email,
        password,
        role
      });
      toast.success(response.data.message);
      setShowOTP(true);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/verify-otp`, {
        email,
        otp
      });
      toast.success('Email verified successfully!');
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      if (response.data.user.role === 'seller') {
        navigate('/seller/dashboard');
      } else {
        navigate('/marketplace');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/login`, {
        email,
        password
      });
      toast.success('Login successful!');
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      if (response.data.user.role === 'seller') {
        navigate('/seller/dashboard');
      } else {
        navigate('/marketplace');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  if (showOTP) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center px-6">
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-8 w-full max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="w-8 h-8 text-indigo-600" />
            <h2 className="text-2xl font-bold text-slate-900">Verify Your Email</h2>
          </div>
          <p className="text-slate-600 mb-6">Enter the 6-digit OTP sent to your email (check console logs)</p>
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div>
              <Label htmlFor="otp">OTP Code</Label>
              <Input
                id="otp"
                data-testid="otp-input"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>
            <Button
              data-testid="verify-otp-btn"
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-6"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      <div className="max-w-7xl mx-auto px-6 py-6">
        <Button
          data-testid="back-home-btn"
          onClick={() => navigate('/')}
          variant="ghost"
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Button>
      </div>
      
      <div className="flex items-center justify-center px-6 pb-20">
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-8 w-full max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="w-8 h-8 text-indigo-600" />
            <h2 className="text-2xl font-bold text-slate-900">
              {isSignup ? 'Create Account' : 'Welcome Back'}
            </h2>
          </div>

          <form onSubmit={isSignup ? handleSignup : handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                data-testid="email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                data-testid="password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>

            {isSignup && (
              <div>
                <Label>I am a</Label>
                <div className="flex gap-4 mt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      data-testid="role-buyer"
                      type="radio"
                      name="role"
                      value="buyer"
                      checked={role === 'buyer'}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <span className="text-slate-700">Buyer</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      data-testid="role-seller"
                      type="radio"
                      name="role"
                      value="seller"
                      checked={role === 'seller'}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <span className="text-slate-700">Seller</span>
                  </label>
                </div>
              </div>
            )}

            <Button
              data-testid="auth-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-6"
            >
              {loading ? 'Please wait...' : isSignup ? 'Sign Up' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              data-testid="toggle-auth-mode-btn"
              onClick={() => setIsSignup(!isSignup)}
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              {isSignup ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}