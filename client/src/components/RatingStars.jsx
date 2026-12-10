import { Star } from 'lucide-react';

/**
 * نمایش امتیاز ستاره‌ای — قابل تعامل برای ثبت نظر
 */
export default function RatingStars({ value = 0, onChange, size = 18, readOnly }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div className="stars" role={readOnly ? 'img' : 'radiogroup'} aria-label={`امتیاز ${value} از ۵`}>
      {stars.map((s) => (
        <button
          key={s}
          type="button"
          disabled={readOnly}
          onClick={() => onChange?.(s)}
          aria-label={`${s} ستاره`}
          style={{
            cursor: readOnly ? 'default' : 'pointer',
            color: s <= Math.round(value) ? 'var(--gold)' : 'var(--bg-4)',
            padding: 2,
            transition: 'transform .15s ease',
          }}
        >
          <Star
            size={size}
            fill={s <= Math.round(value) ? 'currentColor' : 'none'}
            strokeWidth={1.8}
          />
        </button>
      ))}
    </div>
  );
}
