import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Marketplace from './pages/Marketplace';
import AppDetail from './pages/AppDetail';
import SellerDashboard from './pages/SellerDashboard';
import CreateApp from './pages/CreateApp';
import MyPurchases from './pages/MyPurchases';
import AdminPanel from './pages/AdminPanel';
import AffiliateDashboard from './pages/AffiliateDashboard';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App min-h-screen bg-slate-50">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/app/:appId" element={<AppDetail />} />
          <Route path="/seller/dashboard" element={<SellerDashboard />} />
          <Route path="/seller/create" element={<CreateApp />} />
          <Route path="/my-purchases" element={<MyPurchases />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/affiliate" element={<AffiliateDashboard />} />
        </Routes>
        <Toaster position="top-center" />
      </div>
    </Router>
  );
}

export default App;