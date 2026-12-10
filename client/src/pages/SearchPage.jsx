import { useSearchParams, Link } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { Search, PackageSearch, X } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { formatPrice } from '../lib/format';

/**
 * صفحه جستجوی زنده — عبارت و فیلترها از URL خوانده می‌شوند
 */
export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const [input, setInput] = useState(q);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);

  useSeo(q ? `جستجوی «${q}»` : 'جستجوی محصولات', 'جستجو و خرید آنلاین محصولات در فروشگاه رها استور');

  // همگام‌سازی ورودی با URL
  useEffect(() => setInput(q), [q]);

  // جستجوی زنده با debounce روی تایپ
  const onType = (value) => {
    setInput(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (value.trim()) next.set('q', value.trim());
      else next.delete('q');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 350);
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get('/products', { search: q || undefined, sort, page: String(page), limit: 12 })
      .then((d) => alive && setData(d))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [q, sort, page]);

  const setParam = (patch, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>جستجوی محصولات</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>جستجو</span>
          </div>
        </div>

        <div className="mt-3" style={{ maxWidth: 620, position: 'relative' }}>
          <Search
            size={18}
            style={{
              position: 'absolute',
              insetInlineStart: 15,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-3)',
              pointerEvents: 'none',
            }}
          />
          <input
            className="input"
            style={{ paddingInlineStart: 46, borderRadius: 999, paddingBlock: 13 }}
            placeholder="نام محصول، برند یا کلمه کلیدی..."
            value={input}
            onChange={(e) => onType(e.target.value)}
            autoFocus
            aria-label="عبارت جستجو"
          />
          {input && (
            <button
              onClick={() => onType('')}
              aria-label="پاک کردن جستجو"
              style={{
                position: 'absolute',
                insetInlineEnd: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-3)',
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="shop-toolbar mt-4">
          <span className="count">
            {q ? (
              <>
                <strong>{formatPrice(data.total)}</strong> نتیجه برای «{q}»
              </>
            ) : (
              <>همه محصولات</>
            )}
          </span>
          <select
            className="select"
            value={sort}
            onChange={(e) => setParam({ sort: e.target.value === 'newest' ? '' : e.target.value })}
            aria-label="مرتب‌سازی"
          >
            <option value="newest">جدیدترین</option>
            <option value="bestseller">پرفروش‌ترین</option>
            <option value="price-asc">ارزان‌ترین</option>
            <option value="price-desc">گران‌ترین</option>
            <option value="rating">بیشترین امتیاز</option>
          </select>
        </div>

        {loading ? (
          <div className="grid grid-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="skeleton" style={{ aspectRatio: '4/5.7' }} />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={q ? `نتیجه‌ای برای «${q}» پیدا نشد` : 'محصولی موجود نیست'}
            description="عبارت دیگری امتحان کنید یا از دسته‌بندی‌ها دیدن کنید"
            action="مشاهده فروشگاه"
            actionTo="/shop"
          />
        ) : (
          <>
            <div className="grid grid-4">
              {data.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <Pagination page={page} pages={data.pages} onChange={(p) => setParam({ page: String(p) }, false)} />
          </>
        )}
      </div>
    </div>
  );
}
