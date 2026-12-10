import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Heart,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  ChevronLeft,
  PackageX,
} from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import RatingStars from '../components/RatingStars';
import ProductCard from '../components/ProductCard';
import { formatPrice, finalPrice, discountPercent, formatDate, ORDER_STATUS } from '../lib/format';
import { safeText } from '../lib/sanitize';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [inWishlist, setInWishlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);

  // نظر جدید
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useSeo(product?.name, product?.description?.slice(0, 155));

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setNotFound(false);
    setActiveImg(0);
    setQty(1);
    setSize('');
    setColor('');

    api
      .get(`/products/${slug}`)
      .then((d) => {
        if (!alive) return;
        setProduct(d.product);
        setRelated(d.related || []);
        setInWishlist(!!d.inWishlist);
        setSize(d.product.sizes?.[0] || '');
        setColor(d.product.colors?.[0] || '');
      })
      .catch(() => alive && setNotFound(true))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="loading-block">
            <div className="spinner" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state" style={{ minHeight: '50vh' }}>
            <PackageX size={54} />
            <h3>محصول یافت نشد</h3>
            <p>محصول مورد نظر وجود ندارد یا از فروشگاه حذف شده است</p>
            <Link to="/shop" className="btn btn-primary">
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const now = finalPrice(product);
  const off = discountPercent(product.price, product.discountPrice);
  const out = product.stock <= 0;
  const low = !out && product.stock <= 5;

  const toggleWishlist = async () => {
    if (!user) {
      toast('برای استفاده از علاقه‌مندی‌ها وارد شوید', 'info');
      navigate('/login');
      return;
    }
    try {
      const d = await api.post(`/wishlist/${product.id}`, {});
      setInWishlist(d.inWishlist);
      toast(d.message, d.inWishlist ? 'success' : 'info');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const addToCart = () => {
    if (out) return toast('این محصول ناموجود است', 'error');
    if (product.sizes.length > 0 && !size) return toast('لطفاً سایز را انتخاب کنید', 'error');
    if (product.colors.length > 0 && !color) return toast('لطفاً رنگ را انتخاب کنید', 'error');
    add(product, { size, color, quantity: qty });
    toast('محصول به سبد خرید اضافه شد');
  };

  const buyNow = () => {
    addToCart();
    navigate('/cart');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      toast('برای ثبت نظر وارد شوید', 'info');
      navigate('/login');
      return;
    }
    if (!comment.trim()) return toast('متن نظر را بنویسید', 'error');
    setSubmittingReview(true);
    try {
      await api.post(`/products/${product.id}/reviews`, { rating, comment });
      toast('نظر شما ثبت شد');
      setComment('');
      const d = await api.get(`/products/${slug}`);
      setProduct(d.product);
      setRelated(d.related || []);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-head" style={{ paddingBottom: 0 }}>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <Link to={`/category/${product.category?.slug}`}>{product.category?.name}</Link>
            <span className="sep">/</span>
            <span>{product.name}</span>
          </div>
        </div>

        <div className="product-detail">
          {/* ── گالری ── */}
          <div className="gallery">
            <div className="gallery__main">
              <img
                key={activeImg}
                src={product.images?.[activeImg] || ''}
                alt={`${product.name} — تصویر ${activeImg + 1}`}
              />
            </div>
            {product.images?.length > 1 && (
              <div className="gallery__thumbs">
                {product.images.map((img, i) => (
                  <button
                    key={img + i}
                    className={i === activeImg ? 'active' : ''}
                    onClick={() => setActiveImg(i)}
                    aria-label={`تصویر ${i + 1}`}
                  >
                    <img src={img} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── اطلاعات ── */}
          <div className="pd-info">
            {product.brand && <div className="brand">برند {product.brand}</div>}
            <h1>{product.name}</h1>

            <div className="pd-meta">
              <span className="flex" style={{ gap: 5 }}>
                <RatingStars value={product.avgRating} size={15} readOnly />
                {Number(product.avgRating || 0).toLocaleString('fa-IR', { maximumFractionDigits: 1 })}
              </span>
              <span className="dot" />
              <span>{formatPrice(product.reviewCount)} نظر</span>
              <span className="dot" />
              <span>{formatPrice(product.soldCount)} فروش</span>
              <span className="dot" />
              <span>دسته: {product.category?.name}</span>
            </div>

            <div className="pd-price-box">
              <div>
                <div className="price-now">
                  {formatPrice(now)} <span className="price-currency">تومان</span>
                </div>
                {off > 0 && (
                  <div style={{ marginTop: 6 }}>
                    <span className="price-old" style={{ fontSize: 15 }}>
                      {formatPrice(product.price)} تومان
                    </span>
                  </div>
                )}
              </div>
              {off > 0 && <span className="off-tag">٪{formatPrice(off)} تخفیف</span>}
            </div>

            <div className={`stock-line ${out ? 'stock-out' : low ? 'stock-low' : 'stock-ok'}`}>
              {out ? (
                <>
                  <PackageX size={16} /> ناموجود
                </>
              ) : low ? (
                <>
                  <Star size={15} fill="currentColor" /> فقط {formatPrice(product.stock)} عدد موجود
                </>
              ) : (
                <>
                  <ShieldCheck size={16} /> موجود در انبار ({formatPrice(product.stock)} عدد)
                </>
              )}
            </div>

            <div className="pd-options">
              {product.sizes?.length > 0 && (
                <div>
                  <h4>سایز</h4>
                  <div className="size-list">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        className={`size-btn ${size === s ? 'active' : ''}`}
                        onClick={() => setSize(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.colors?.length > 0 && (
                <div>
                  <h4>رنگ</h4>
                  <div className="color-list">
                    {product.colors.map((c) => (
                      <button
                        key={c}
                        className={`color-btn ${color === c ? 'active' : ''}`}
                        onClick={() => setColor(c)}
                      >
                        <span
                          className="swatch"
                          style={{ background: COLOR_MAP[c] || 'linear-gradient(135deg,#888,#555)' }}
                        />
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4>تعداد</h4>
                <div className="qty-stepper" role="group" aria-label="تعداد">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
                    −
                  </button>
                  <span className="qty">{qty.toLocaleString('fa-IR')}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(10, product.stock, q + 1))}
                    disabled={qty >= Math.min(10, product.stock)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="pd-actions">
              <button className="btn btn-primary btn-lg" onClick={addToCart} disabled={out}>
                <ShoppingBag size={18} /> افزودن به سبد خرید
              </button>
              <button className="btn btn-outline btn-lg" onClick={buyNow} disabled={out}>
                خرید فوری
              </button>
              <button
                className={`btn wish-btn ${inWishlist ? 'active' : ''}`}
                onClick={toggleWishlist}
                aria-label="علاقه‌مندی"
                aria-pressed={inWishlist}
              >
                <Heart size={20} fill={inWishlist ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="pd-desc">
              <h3>توضیحات محصول</h3>
              <p>{safeText(product.description)}</p>
            </div>

            <div className="features" style={{ marginTop: 18, gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="feature" style={{ padding: 14 }}>
                <div className="feature__icon" style={{ width: 40, height: 40 }}>
                  <Truck size={18} />
                </div>
                <div>
                  <h4 style={{ fontSize: 13 }}>ارسال سریع</h4>
                </div>
              </div>
              <div className="feature" style={{ padding: 14 }}>
                <div className="feature__icon" style={{ width: 40, height: 40 }}>
                  <RotateCcw size={18} />
                </div>
                <div>
                  <h4 style={{ fontSize: 13 }}>۷ روز ضمانت بازگشت</h4>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── نظرات ── */}
        <section className="reviews-section" aria-labelledby="reviews-title">
          <div className="section__head">
            <h2 className="section__title" id="reviews-title">
              نظرات کاربران ({formatPrice(product.reviews?.length || 0)})
            </h2>
          </div>

          <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', gap: 26, alignItems: 'start' }}>
            <div className="card card-pad">
              {product.reviews?.length === 0 && (
                <p className="text-dim" style={{ padding: '18px 0' }}>
                  هنوز نظری برای این محصول ثبت نشده است؛ اولین نفری باشید که نظر می‌دهد.
                </p>
              )}
              {product.reviews?.map((r) => (
                <div key={r.id} className="review">
                  <div className="review__avatar">{(r.user?.name || 'م').charAt(0)}</div>
                  <div style={{ flex: 1 }}>
                    <div className="review__head">
                      <span className="name">{safeText(r.user?.name)}</span>
                      <RatingStars value={r.rating} size={14} readOnly />
                      <span className="date">{formatDate(r.createdAt)}</span>
                    </div>
                    <p className="review__body">{safeText(r.comment)}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* فرم ثبت نظر */}
            <div className="card card-pad" style={{ position: 'sticky', top: 'calc(var(--header-h) + 16px)' }}>
              <h3 style={{ fontSize: 16, marginBottom: 16 }}>ثبت نظر جدید</h3>
              {user ? (
                <form onSubmit={submitReview} className="flex" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 14 }}>
                  <div className="field">
                    <label>امتیاز شما</label>
                    <RatingStars value={rating} onChange={setRating} size={26} />
                  </div>
                  <div className="field">
                    <label htmlFor="review-text">متن نظر</label>
                    <textarea
                      id="review-text"
                      className="textarea"
                      placeholder="تجربه خود از این محصول را بنویسید..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      maxLength={1000}
                      required
                    />
                  </div>
                  <button className="btn btn-primary" disabled={submittingReview}>
                    {submittingReview ? 'در حال ارسال...' : 'ارسال نظر'}
                  </button>
                </form>
              ) : (
                <div className="text-dim" style={{ fontSize: 14, lineHeight: 2 }}>
                  برای ثبت نظر باید وارد حساب کاربری شوید.
                  <div className="mt-2">
                    <Link to="/login" className="btn btn-outline btn-sm">
                      ورود به حساب
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── محصولات مرتبط ── */}
        {related.length > 0 && (
          <section className="section" aria-labelledby="related-title">
            <div className="section__head">
              <h2 className="section__title" id="related-title">
                محصولات مرتبط
              </h2>
              <Link to={`/category/${product.category?.slug}`} className="section__link">
                مشاهده همه <ChevronLeft size={15} />
              </Link>
            </div>
            <div className="grid grid-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/** نگاشت رنگ‌های رایج به CSS (برای دایره رنگ) */
const COLOR_MAP = {
  مشکی: '#1a1a1a',
  سرمه‌ای: '#1f2a44',
  سفید: '#f2f2f2',
  کرم: '#e8dcc0',
  شیری: '#f5efe2',
  آبی: '#4a90d9',
  'آبی آسمانی': '#87ceeb',
  'آبی تیره': '#2c4a72',
  زیتونی: '#5c6b3c',
  'سبز زیتونی': '#5f7143',
  خاکستری: '#8a8a8f',
  صورتی: '#e8a0b4',
  قهوه‌ای: '#6b4a2e',
};
