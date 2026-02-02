import { CheckCircle } from 'lucide-react';

export default function VerifiedBadge({ size = 'small' }) {
  const sizeClasses = {
    small: 'text-xs px-2 py-0.5',
    medium: 'text-sm px-3 py-1',
    large: 'text-base px-4 py-1.5'
  };

  const iconSizes = {
    small: 'w-3 h-3',
    medium: 'w-4 h-4',
    large: 'w-5 h-5'
  };

  return (
    <span
      data-testid="verified-badge"
      className={`inline-flex items-center gap-1 bg-indigo-100 text-indigo-700 font-medium rounded-full ${sizeClasses[size]}`}
    >
      <CheckCircle className={iconSizes[size]} />
      Verified Seller
    </span>
  );
}