import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { SlidersHorizontal, X, PackageSearch } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { formatPrice } from '../lib/format';

/**
 * صفحه فروشگاه / دسته‌بندی با فیلترهای برند، سایز، رنگ، قیمت و مرتب‌سازی
 */
export default function Shop() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [facets, setFacets] = useState({ brands: [], sizes: [], colors: [], price: { min: 0, max: 0 } });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = slug || searchParams.get('category') || '';
  const gender = !slug ? searchParams.get('gender') || '' : '';
  const page = Number(searchParams.get('page')) || 1;
  const sort = searchParams.get('sort') || 'newest';
  const brand = searchParams.get('brand') || '';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const title = slug === 'men' ? 'پوشاک مردانه' : slug === 'women' ? 'پوشاک زنانه' : 'همه محصولات';
  useSeo(title, `خرید ${title} با بهترین کیفیت و قیمت از فروشگاه رها استور`);

  const query = useMemo(
    () => ({
      category: category || undefined,
      gender: gender || undefined,
      brand: brand || undefined,
      size: size || undefined,
      color: color || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      sort,
      page: String(page),
      limit: '12',
    }),
    [category, gender, brand, size, color, minPrice, maxPrice, sort, page]
  );

  // دریافت محصولات
  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get('/products', query)
      .then((d) => alive && setData(d))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [query]);

  // دریافت فیلترها
  useEffect(() => {
    let alive = true;
    api
      .get('/products/facets', { category: category || undefined, gender: gender || undefined })
      .then((d) => alive && setFacets(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [category, gender]);

  const setParam = useCallback(
    (patch, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === '' || v == null) next.delete(k);
        else next.set(k, v);
      });
      if (resetPage) next.delete('page');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const toggleMulti = (key, value) => {
    const current = (searchParams.get(key) || '').split(',').filter(Boolean);
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setParam({ [key]: next.join(',') });
  };

  const isMultiActive = (key, value) => (searchParams.get(key) || '').split(',').includes(value);

  const clearFilters = () => {
    setSearchParams(category ? { category } : {}, { replace: true });
  };

  const activeChips = [
    brand && { key: 'brand', label: `برند: ${brand}` },
    size && { key: 'size', label: `سایز: ${size}` },
    color && { key: 'color', label: `رنگ: ${color}` },
    minPrice && { key: 'minPrice', label: `از ${formatPrice(minPrice)} تومان` },
    maxPrice && { key: 'maxPrice', label: `تا ${formatPrice(maxPrice)} تومان` },
  ].filter(Boolean);

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>{title}</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>{title}</span>
          </div>
        </div>

        <div className="shop-layout">
          {/* ── فیلترها ── */}
          <aside className={`filters ${filtersOpen ? 'open' : ''}`} aria-label="فیلتر محصولات">
            <div className="flex-between">
              <h4 style={{ fontSize: 15, color: 'var(--cream)' }}>فیلترها</h4>
              {(activeChips.length > 0 || size || brand || color) && (
                <button onClick={clearFilters} style={{ color: 'var(--gold)', fontSize: 12.5 }}>
                  پاک کردن همه
                </button>
              )}
            </div>

            <div className="filters__group">
              <h4>قیمت (تومان)</h4>
              <div className="price-inputs">
                <input
                  className="input"
                  type="number"
                  placeholder={`از ${formatPrice(facets.price.min)}`}
                  defaultValue={minPrice}
                  key={`min-${minPrice}`}
                  onBlur={(e) => setParam({ minPrice: e.target.value })}
                  aria-label="حداقل قیمت"
                />
                <span>—</span>
                <input
                  className="input"
                  type="number"
                  placeholder={`تا ${formatPrice(facets.price.max)}`}
                  defaultValue={maxPrice}
                  key={`max-${maxPrice}`}
                  onBlur={(e) => setParam({ maxPrice: e.target.value })}
                  aria-label="حداکثر قیمت"
                />
              </div>
            </div>

            {facets.brands.length > 0 && (
              <div className="filters__group">
                <h4>برند</h4>
                <div className="filters__list">
                  {facets.brands.map((b) => (
                    <label key={b} className="checkbox">
                      <input
                        type="checkbox"
                        checked={isMultiActive('brand', b)}
                        onChange={() => toggleMulti('brand', b)}
                      />
                      {b}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {facets.sizes.length > 0 && (
              <div className="filters__group">
                <h4>سایز</h4>
                <div className="filters__chips">
                  {facets.sizes.map((s) => (
                    <button
                      key={s}
                      className={`chip ${isMultiActive('size', s) ? 'active' : ''}`}
                      onClick={() => toggleMulti('size', s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {facets.colors.length > 0 && (
              <div className="filters__group">
                <h4>رنگ</h4>
                <div className="filters__chips">
                  {facets.colors.map((c) => (
                    <button
                      key={c}
                      className={`chip ${isMultiActive('color', c) ? 'active' : ''}`}
                      onClick={() => toggleMulti('color', c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* ── لیست محصولات ── */}
          <div>
            <div className="shop-toolbar">
              <span className="count">
                <strong>{formatPrice(data.total)}</strong> محصول یافت شد
              </span>
              <div className="actions">
                <button
                  className="btn btn-outline btn-sm filter-toggle"
                  onClick={() => setFiltersOpen((v) => !v)}
                >
                  <SlidersHorizontal size={15} /> فیلترها
                </button>
                <select
                  className="select"
                  value={sort}
                  onChange={(e) => setParam({ sort: e.target.value })}
                  aria-label="مرتب‌سازی"
                >
                  <option value="newest">جدیدترین</option>
                  <option value="bestseller">پرفروش‌ترین</option>
                  <option value="price-asc">ارزان‌ترین</option>
                  <option value="price-desc">گران‌ترین</option>
                  <option value="rating">بیشترین امتیاز</option>
                </select>
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="active-filters">
                {activeChips.map((c) => (
                  <button key={c.key} className="chip active" onClick={() => setParam({ [c.key]: '' })}>
                    {c.label} <X size={13} />
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <div className="grid grid-4">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ aspectRatio: '4/5.7' }} />
                ))}
              </div>
            ) : data.items.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="محصولی با این فیلترها پیدا نشد"
                description="فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید"
                action="پاک کردن فیلترها"
                actionTo={category ? `/category/${category}` : '/shop'}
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
      </div>
    </div>
  );
}
