import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Truck,
  ShieldCheck,
  RefreshCw,
  Headphones,
  ArrowLeft,
  Sparkles,
  Flame,
  Star,
} from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import ProductCard from '../components/ProductCard';

const FEATURES = [
  { icon: Truck, title: 'ارسال سریع', desc: 'به سراسر ایران در کمترین زمان' },
  { icon: ShieldCheck, title: 'پرداخت امن', desc: 'درگاه معتبر زرین‌پال' },
  { icon: RefreshCw, title: 'ضمانت بازگشت', desc: 'تا ۷ روز امکان تعویض' },
  { icon: Headphones, title: 'پشتیبانی', desc: 'پاسخ‌گویی همه‌روزه' },
];

export default function Home() {
  useSeo('فروشگاه اینترنتی پوشاک زنانه و مردانه', 'خرید پوشاک زنانه و مردانه با کیفیت عالی، تخفیف‌های ویژه و ارسال سریع از رها استور');

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [best, setBest] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [cats, feat, lat, bst] = await Promise.all([
          api.get('/categories'),
          api.get('/products', { featured: 'true', limit: 8 }),
          api.get('/products', { sort: 'newest', limit: 8 }),
          api.get('/products', { sort: 'bestseller', limit: 8 }),
        ]);
        if (!alive) return;
        setCategories(cats.items || []);
        setFeatured(feat.items || []);
        setLatest(lat.items || []);
        setBest(bst.items || []);
      } catch {
        /* خطا در هدر نمایش داده می‌شود */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const renderGrid = (items) => (
    <div className="grid grid-4">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );

  return (
    <div className="page">
      <div className="container">
        {/* ── بنر اصلی ── */}
        <section className="hero fade-up" aria-label="بنر تبلیغاتی">
          <img className="hero__bg" src="/images/banners/hero.jpg" alt="" aria-hidden />
          <div className="hero__overlay" />
          <div className="hero__content">
            <div className="hero__kicker">فروش ویژه فصل • تا ۳۰٪ تخفیف</div>
            <h1 className="hero__title">
              استایل خاص، <em>رها از شلوغی</em>
              <br />
              پوشاک زنانه و مردانه
            </h1>
            <p className="hero__desc">
              مجموعه‌ای از جدیدترین پوشاک با پارچه‌های درجه‌یک، دوخت حرفه‌ای و قیمت مناسب — همراه با
              ارسال سریع و پرداخت امن.
            </p>
            <div className="hero__actions">
              <Link to="/category/women" className="btn btn-primary btn-lg">
                خرید زنانه <ArrowLeft size={18} />
              </Link>
              <Link to="/category/men" className="btn btn-outline btn-lg">
                خرید مردانه
              </Link>
            </div>
          </div>
        </section>

        {/* ── دسته‌بندی‌ها ── */}
        <section className="section" aria-labelledby="cats-title">
          <div className="section__head">
            <h2 className="section__title" id="cats-title">
              خرید بر اساس دسته‌بندی
            </h2>
          </div>
          <div className="grid grid-2">
            {categories.map((c) => (
              <Link key={c.id} to={`/category/${c.slug}`} className="category-card">
                <img src={c.image || '/images/banners/hero.jpg'} alt={c.name} loading="lazy" />
                <div className="category-card__overlay">
                  <h3>{c.name}</h3>
                  <span>{c.productCount.toLocaleString('fa-IR')} محصول • مشاهده مجموعه</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── محصولات ویژه ── */}
        <section className="section" aria-labelledby="feat-title">
          <div className="section__head">
            <h2 className="section__title" id="feat-title">
              <Sparkles size={20} color="var(--gold)" /> محصولات ویژه
            </h2>
            <Link to="/shop" className="section__link">
              مشاهده همه <ArrowLeft size={15} />
            </Link>
          </div>
          {loading ? (
            <div className="grid grid-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="skeleton" style={{ aspectRatio: '4/5.7' }} />
              ))}
            </div>
          ) : (
            renderGrid(featured)
          )}
        </section>

        {/* ── پرفروش‌ترین ── */}
        {best.length > 0 && (
          <section className="section" aria-labelledby="best-title">
            <div className="section__head">
              <h2 className="section__title" id="best-title">
                <Flame size={20} color="var(--gold)" /> پرفروش‌ترین‌ها
              </h2>
              <Link to="/search?sort=bestseller" className="section__link">
                مشاهده همه <ArrowLeft size={15} />
              </Link>
            </div>
            {renderGrid(best)}
          </section>
        )}

        {/* ── جدیدترین ── */}
        <section className="section" aria-labelledby="new-title">
          <div className="section__head">
            <h2 className="section__title" id="new-title">
              جدیدترین محصولات
            </h2>
            <Link to="/search?sort=newest" className="section__link">
              مشاهده همه <ArrowLeft size={15} />
            </Link>
          </div>
          {renderGrid(latest)}
        </section>

        {/* ── ویژگی‌ها ── */}
        <section className="features" aria-label="مزایای خرید">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature">
              <div className="feature__icon">
                <f.icon size={23} />
              </div>
              <div>
                <h4>{f.title}</h4>
                <p>{f.desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* ── نظرات نمونه ── */}
        <section className="section" aria-labelledby="social-title">
          <div className="section__head">
            <h2 className="section__title" id="social-title">
              <Star size={20} color="var(--gold)" /> نظر مشتریان
            </h2>
          </div>
          <div className="grid grid-3">
            {[
              { name: 'سارا م.', text: 'کیفیت مانتو عالی بود، دقیقاً مثل عکس سایت. ارسال هم سریع انجام شد.' },
              { name: 'رضا ک.', text: 'هودی مشکی پارچه سنگین و باکیفیتی داشت. قطعاً دوباره خرید می‌کنم.' },
              { name: 'مریم ا.', text: 'پیراهن سفید خیلی شیک بود و زود به دستم رسید. ممنون از رها استور.' },
            ].map((r) => (
              <div key={r.name} className="card card-pad fade-up">
                <div className="flex" style={{ gap: 10, marginBottom: 10 }}>
                  <div className="review__avatar">{r.name.charAt(0)}</div>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--cream)', fontSize: 14 }}>{r.name}</div>
                    <div className="stars" aria-label="۵ از ۵">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} fill="currentColor" />
                      ))}
                    </div>
                  </div>
                </div>
                <p style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 2 }}>{r.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
