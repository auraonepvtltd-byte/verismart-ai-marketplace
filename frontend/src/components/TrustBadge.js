import { Shield, AlertTriangle, CheckCircle } from 'lucide-react';

export default function TrustBadge({ score, riskLevel, size = 'medium' }) {
  const getColorClasses = () => {
    if (riskLevel === 'Verified Safe') {
      return {
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        text: 'text-emerald-600',
        icon: CheckCircle
      };
    } else if (riskLevel === 'High Risk') {
      return {
        bg: 'bg-red-50',
        border: 'border-red-200',
        text: 'text-red-600',
        icon: AlertTriangle
      };
    } else {
      return {
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        text: 'text-amber-600',
        icon: AlertTriangle
      };
    }
  };

  const colors = getColorClasses();
  const Icon = colors.icon;

  const sizeClasses = {
    small: {
      container: 'p-3',
      score: 'text-2xl',
      label: 'text-xs',
      icon: 'w-4 h-4'
    },
    medium: {
      container: 'p-4',
      score: 'text-3xl',
      label: 'text-sm',
      icon: 'w-5 h-5'
    },
    large: {
      container: 'p-6',
      score: 'text-4xl',
      label: 'text-base',
      icon: 'w-6 h-6'
    }
  };

  const s = sizeClasses[size];

  return (
    <div data-testid="trust-badge" className={`${colors.bg} ${colors.border} border-2 rounded-xl ${s.container} transition-all duration-200`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className={`${s.icon} ${colors.text}`} />
          <span className={`font-bold ${colors.text} ${s.label}`}>{riskLevel}</span>
        </div>
      </div>
      
      <div className="flex items-baseline gap-2">
        <div className={`font-bold ${colors.text} ${s.score}`}>{score}</div>
        <div className={`${colors.text} ${s.label} font-medium`}>/100</div>
      </div>
      
      <div className="mt-3">
        <div className="w-full bg-white rounded-full h-2 overflow-hidden">
          <div 
            className={`h-full transition-all duration-500 ${colors.text.replace('text-', 'bg-')}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    </div>
  );
}