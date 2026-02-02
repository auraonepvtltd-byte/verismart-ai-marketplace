import { ExternalLink } from 'lucide-react';
import TrustBadge from './TrustBadge';

export default function AppCard({ app, onClick }) {
  return (
    <div
      data-testid={`app-card-${app.id}`}
      onClick={onClick}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group"
    >
      <div className="p-6">
        <div className="mb-4">
          <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full mb-3">
            {app.category}
          </span>
          <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
            {app.name}
          </h3>
          <p className="text-slate-600 text-sm line-clamp-2">{app.description}</p>
        </div>

        <div className="mb-4">
          <TrustBadge score={app.trust_score} riskLevel={app.risk_level} size="small" />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-slate-900">${app.pricing_amount}</div>
            <div className="text-xs text-slate-500">{app.pricing_type === 'monthly' ? '/month' : 'one-time'}</div>
          </div>
          <ExternalLink className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
        </div>
      </div>
    </div>
  );
}