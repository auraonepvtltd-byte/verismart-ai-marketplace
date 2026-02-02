import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Shield, ArrowLeft, Mail, Lock, User } from 'lucide-react';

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
  const [resendCooldown, setResendCooldown] = useState(0);

  const startResendCooldown = () => {
    setResendCooldown(60);
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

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
      startResendCooldown();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;
    
    setLoading(true);
    try {
      await axios.post(`${API}/auth/send-otp`, { email });
      toast.success('New OTP sent to your email');
      startResendCooldown();
    } catch (error) {
      if (error.response?.status === 429) {
        toast.error(error.response.data.detail);
      } else {
        toast.error('Failed to resend OTP');
      }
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
      } else if (response.data.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/marketplace');
      }
    } catch (error) {
      if (error.response?.status === 403) {
        // Email not verified
        toast.error(error.response.data.detail);
        setIsSignup(true);
        setShowOTP(true);
        // Trigger OTP send
        try {
          await axios.post(`${API}/auth/send-otp`, { email });
          toast.info('OTP sent to your email');
          startResendCooldown();
        } catch (err) {
          console.error('Failed to send OTP:', err);
        }
      } else {
        toast.error(error.response?.data?.detail || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  if (showOTP) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center px-6">
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-8 w-full max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
              <Mail className="w-6 h-6 text-indigo-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Verify Your Email</h2>
          </div>
          <p className="text-slate-600 mb-6">
            We've sent a 6-digit verification code to <strong>{email}</strong>. Please enter it below.
          </p>
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div>
              <Label htmlFor="otp">Verification Code</Label>
              <Input
                id="otp"
                data-testid="otp-input"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="rounded-lg border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-center text-2xl tracking-widest font-mono"
                placeholder="000000"
                required
              />
              <p className="text-sm text-slate-500 mt-2">Code expires in 5 minutes</p>
            </div>
            <Button
              data-testid="verify-otp-btn"
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-6"
            >
              {loading ? 'Verifying...' : 'Verify Email'}
            </Button>
          </form>
          
          <div className="mt-6 text-center">
            <button
              onClick={handleResendOTP}
              disabled={resendCooldown > 0 || loading}
              className={`text-sm font-medium ${
                resendCooldown > 0 
                  ? 'text-slate-400 cursor-not-allowed' 
                  : 'text-indigo-600 hover:text-indigo-700'
              }`}
            >
              {resendCooldown > 0 
                ? `Resend code in ${resendCooldown}s` 
                : 'Resend verification code'}
            </button>
          </div>
          
          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setShowOTP(false);
                setOtp('');
              }}
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              ← Back to login
            </button>
          </div>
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
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email
              </Label>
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
              <Label htmlFor="password" className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Password
              </Label>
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
                <Label className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4" />
                  I am a
                </Label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer flex-1">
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
                  <label className="flex items-center gap-2 cursor-pointer flex-1">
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

          {isSignup && (
            <div className="mt-6 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
              <p className="text-sm text-indigo-800">
                ✉️ You'll receive a verification code via email to complete registration.
              </p>
            </div>
          )}

          <div className="mt-6 text-center">
            <button
              data-testid="toggle-auth-mode-btn"
              onClick={() => {
                setIsSignup(!isSignup);
                setShowOTP(false);
                setOtp('');
              }}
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
