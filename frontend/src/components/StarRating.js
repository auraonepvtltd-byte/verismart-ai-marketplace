import { Star } from 'lucide-react';

export default function StarRating({ rating, maxRating = 5, showNumber = true, size = 'small' }) {
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-5 h-5',
    large: 'w-6 h-6'
  };

  return (
    <div className="flex items-center gap-1">
      {[...Array(maxRating)].map((_, index) => {
        const starValue = index + 1;
        const isFilled = starValue <= Math.floor(rating);
        const isHalf = !isFilled && starValue - 0.5 <= rating;

        return (
          <Star
            key={index}
            className={`${sizeClasses[size]} ${
              isFilled ? 'fill-yellow-400 text-yellow-400' : isHalf ? 'fill-yellow-200 text-yellow-400' : 'text-slate-300'
            }`}
          />
        );
      })}
      {showNumber && (
        <span className="text-sm text-slate-600 ml-1">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}

export function InteractiveStarRating({ rating, onChange, size = 'large' }) {
  const [hover, setHover] = useState(0);

  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-5 h-5',
    large: 'w-8 h-8'
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          data-testid={`star-${star}`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          className="cursor-pointer transition-all hover:scale-110"
        >
          <Star
            className={`${sizeClasses[size]} ${
              star <= (hover || rating) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

import { useState } from 'react';