import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, TrendingUp, CheckCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Landing() {
  const navigate = useNavigate();
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      {/* Navigation */}
      <nav className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">AI App Market</span>
          </div>
          <Button 
            data-testid="nav-login-btn"
            onClick={() => navigate('/auth')}
            className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5"
          >
            Sign In
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className={`text-center transition-all duration-1000 ${
          isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
        }`}>
          <h1 className="text-6xl lg:text-7xl font-bold text-slate-900 mb-6 leading-tight">
            The Trusted Marketplace
            <br />
            <span className="text-indigo-600">for AI Apps</span>
          </h1>
          <p className="text-xl text-slate-600 mb-10 max-w-3xl mx-auto">
            Every AI app is verified with our Trust & Verification Score.
            Buy and sell with confidence in a marketplace that prioritizes safety.
          </p>
          <div className="flex gap-4 justify-center">
            <Button 
              data-testid="hero-browse-btn"
              onClick={() => navigate('/marketplace')}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-6 text-lg shadow-md hover:shadow-lg transition-all duration-200"
            >
              Browse Apps <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              data-testid="hero-become-seller-btn"
              onClick={() => navigate('/auth')}
              variant="outline"
              className="rounded-full border-slate-200 text-slate-900 hover:bg-slate-50 px-8 py-6 text-lg"
            >
              Become a Seller
            </Button>
          </div>
        </div>
      </section>

      {/* Trust Badge Showcase */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Verified Safe</h3>
            <p className="text-slate-600">Apps with 70+ trust score meet our highest security and quality standards.</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-indigo-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Trust Score System</h3>
            <p className="text-slate-600">Every app is analyzed with our proprietary trust algorithm and AI verification.</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Transparent Ratings</h3>
            <p className="text-slate-600">AI-powered explanations help you understand the risks and benefits of each app.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 text-white mt-20">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <Shield className="w-6 h-6" />
              <span className="text-lg font-bold">AI App Market</span>
            </div>
            <p className="text-slate-400">© 2026 AI App Market. Building trust in AI.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}