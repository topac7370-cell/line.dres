import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Trash2, ShoppingBag, Ticket, ArrowLeft, CheckCircle2, X } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { formatPrice } from '../lib/format';
import EmptyState from '../components/EmptyState';

const FREE_SHIPPING_MIN = 2500000;
const SHIPPING_FEE = 59000;

export default function Cart() {
  useSeo('سبد خرید', 'مدیریت سبد خرید و ادامه فرایند خرید از رها استور');
  const { items, setQuantity, remove, subtotal, savings, coupon, setCoupon, clear, count } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);

  const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  const discount = coupon?.discount || 0;
  const total = Math.max(0, subtotal - discount + shipping);
  const remainingForFree = Math.max(0, FREE_SHIPPING_MIN - subtotal);

  const applyCoupon = async (e) => {
    e?.preventDefault();
    if (!codeInput.trim()) return;
    setChecking(true);
    try {
      const d = await api.post('/coupons/validate', {
        code: codeInput.trim(),
        subtotal,
      });
      setCoupon({ code: d.coupon.code, discount: d.discount, message: d.message });
      toast(d.message || 'کد تخفیف اعمال شد');
      setCodeInput('');
    } catch (err) {
      setCoupon(null);
      toast(err.message || 'کد تخفیف معتبر نیست', 'error');
    } finally {
      setChecking(false);
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    toast('کد تخفیف حذف شد', 'info');
  };

  const goCheckout = () => {
    if (!user) {
      toast('برای ادامه خرید وارد حساب کاربری شوید', 'info');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="page">
        <div className="container">
          <div className="page-head">
            <h1>سبد خرید</h1>
          </div>
          <EmptyState
            icon={ShoppingBag}
            title="سبد خرید شما خالی است"
            description="هنوز محصولی به سبد خرید اضافه نکرده‌اید"
            action="شروع خرید"
            actionTo="/shop"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>سبد خرید</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>سبد خرید</span>
          </div>
        </div>

        <div className="cart-layout">
          <div>
            <div className="flex-between mb-2">
              <span className="text-dim" style={{ fontSize: 14 }}>
                {formatPrice(count)} کالا در سبد شما
              </span>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  clear();
                  toast('سبد خرید خالی شد', 'info');
                }}
              >
                <Trash2 size={15} /> خالی کردن سبد
              </button>
            </div>

            {items.map((it) => {
              const unit = it.discountPrice ?? it.price;
              return (
                <div key={it.key} className="cart-item fade-up">
                  <Link to={`/product/${it.slug}`}>
                    <img src={it.image} alt={it.name} />
                  </Link>
                  <div className="cart-item__info">
                    <Link to={`/product/${it.slug}`}>
                      <h3>{it.name}</h3>
                    </Link>
                    <div className="cart-item__attrs">
                      {it.size && <span>سایز: {it.size}</span>}
                      {it.color && <span>رنگ: {it.color}</span>}
                      {it.brand && <span>برند: {it.brand}</span>}
                    </div>
                    <div className="cart-item__bottom">
                      <div className="qty-stepper" role="group" aria-label={`تعداد ${it.name}`}>
                        <button onClick={() => setQuantity(it.key, it.quantity + 1)} disabled={it.quantity >= Math.min(10, it.stock)}>
                          +
                        </button>
                        <span className="qty">{it.quantity.toLocaleString('fa-IR')}</span>
                        <button onClick={() => setQuantity(it.key, it.quantity - 1)}>−</button>
                      </div>
                      <div style={{ textAlign: 'end' }}>
                        <div className="cart-item__price">
                          {formatPrice(unit * it.quantity)} تومان
                        </div>
                        {it.discountPrice && (
                          <div className="price-old" style={{ fontSize: 12 }}>
                            {formatPrice(it.price * it.quantity)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    className="remove-btn"
                    onClick={() => {
                      remove(it.key);
                      toast('از سبد حذف شد', 'info');
                    }}
                    aria-label={`حذف ${it.name}`}
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              );
            })}

            {remainingForFree > 0 && (
              <div className="alert alert-info mt-2">
                تا ارسال رایگان <strong>{formatPrice(remainingForFree)} تومان</strong> دیگر خرید کنید.
              </div>
            )}
          </div>

          {/* ── خلاصه سفارش ── */}
          <aside className="summary-card" aria-label="خلاصه سفارش">
            <h3>خلاصه سفارش</h3>

            <div className="summary-row">
              <span>قیمت کالاها ({formatPrice(count)})</span>
              <span className="value">{formatPrice(subtotal)} تومان</span>
            </div>
            {savings > 0 && (
              <div className="summary-row discount">
                <span>سود شما از خرید</span>
                <span className="value">{formatPrice(savings)} تومان</span>
              </div>
            )}
            <div className="summary-row">
              <span>هزینه ارسال</span>
              <span className="value">{shipping === 0 ? 'رایگان' : `${formatPrice(shipping)} تومان`}</span>
            </div>

            {coupon && (
              <div className="summary-row discount">
                <span className="flex" style={{ gap: 6 }}>
                  <Ticket size={15} /> {coupon.code}
                  <button onClick={removeCoupon} aria-label="حذف کد تخفیف" style={{ color: 'var(--text-3)' }}>
                    <X size={14} />
                  </button>
                </span>
                <span className="value">− {formatPrice(discount)} تومان</span>
              </div>
            )}

            <div className="summary-row total">
              <span>مبلغ قابل پرداخت</span>
              <span className="value">{formatPrice(total)}</span>
            </div>

            <form className="coupon-row" onSubmit={applyCoupon}>
              <input
                className="input"
                placeholder="کد تخفیف"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                aria-label="کد تخفیف"
              />
              <button className="btn btn-outline btn-sm" disabled={checking} type="submit">
                {checking ? '...' : 'اعمال'}
              </button>
            </form>
            {coupon?.message && (
              <div className="form-hint mt-1" style={{ color: 'var(--success)' }}>
                <CheckCircle2 size={13} style={{ verticalAlign: -2 }} /> {coupon.message}
              </div>
            )}

            <button className="btn btn-primary btn-lg btn-block mt-3" onClick={goCheckout}>
              تکمیل خرید <ArrowLeft size={17} />
            </button>

            <Link
              to="/shop"
              className="btn btn-ghost btn-block mt-2"
              style={{ color: 'var(--text-2)' }}
            >
              ادامه خرید
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
