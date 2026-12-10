import { ChevronRight, ChevronLeft } from 'lucide-react';

/** صفحه‌بندی — در RTL دکمه «قبلی» سمت راست است */
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  const list = [];
  const push = (p) => list.push(p);
  if (pages <= 7) {
    for (let i = 1; i <= pages; i++) push(i);
  } else {
    push(1);
    if (page > 3) push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) push(i);
    if (page < pages - 2) push('...');
    push(pages);
  }

  return (
    <nav className="pagination" aria-label="صفحه‌بندی">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="صفحه قبلی">
        <ChevronRight size={16} />
      </button>
      {list.map((p, i) =>
        p === '...' ? (
          <button key={`e${i}`} disabled style={{ border: 'none', background: 'transparent' }}>
            …
          </button>
        ) : (
          <button key={p} className={p === page ? 'active' : ''} onClick={() => onChange(p)}>
            {p.toLocaleString('fa-IR')}
          </button>
        )
      )}
      <button onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="صفحه بعدی">
        <ChevronLeft size={16} />
      </button>
    </nav>
  );
}
