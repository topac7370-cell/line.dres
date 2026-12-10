import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { MapPin, Ticket, ShieldCheck, Plus, Pencil, Loader2 } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { formatPrice } from '../lib/format';
import EmptyState from '../components/EmptyState';

const FREE_SHIPPING_MIN = 2500000;
const SHIPPING_FEE = 59000;

const emptyAddress = {
  label: '',
  recipient: '',
  mobile: '',
  province: '',
  city: '',
  postalCode: '',
  line: '',
  isDefault: false,
};

export default function Checkout() {
  useSeo('تسویه حساب', 'تکمیل سفارش و پرداخت امن از فروشگاه رها استور');
  const { items, subtotal, coupon, setCoupon, clear } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddr, setSelectedAddr] = useState('');
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addr, setAddr] = useState({ ...emptyAddress, recipient: user?.name || '', mobile: user?.mobile || '' });
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api
      .get('/addresses')
      .then((d) => {
        setAddresses(d.items || []);
        if (d.items?.length) setSelectedAddr(d.items[0].id);
        else setShowAddrForm(true);
      })
      .catch(() => setShowAddrForm(true));
  }, []);

  const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  const discount = coupon?.discount || 0;
  const total = Math.max(0, subtotal - discount + shipping);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const d = await api.post('/coupons/validate', { code: couponInput.trim(), subtotal });
      setCoupon({ code: d.coupon.code, discount: d.discount, message: d.message });
      toast(d.message || 'کد تخفیف اعمال شد');
    } catch (err) {
      setCoupon(null);
      toast(err.message, 'error');
    }
  };

  const validateAddr = () => {
    const e = {};
    if (!addr.recipient.trim() || addr.recipient.trim().length < 2) e.recipient = 'نام گیرنده را وارد کنید';
    if (!/^09\d{9}$/.test(addr.mobile.trim())) e.mobile = 'شماره موبایل معتبر نیست';
    if (!addr.province.trim()) e.province = 'استان را وارد کنید';
    if (!addr.city.trim()) e.city = 'شهر را وارد کنید';
    if (!/^\d{10}$/.test(addr.postalCode.trim())) e.postalCode = 'کد پستی باید ۱۰ رقم باشد';
    if (addr.line.trim().length < 10) e.line = 'نشانی کامل را وارد کنید (حداقل ۱۰ حرف)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submitOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!selectedAddr && !showAddrForm) {
      toast('آدرس تحویل را انتخاب کنید', 'error');
      return;
    }
    if (showAddrForm && !validateAddr()) {
      toast('اطلاعات آدرس را کامل کنید', 'error');
      return;
    }

    setSubmitting(true);
    try {
      // کلید یکتا برای جلوگیری از ثبت سفارش تکراری (دابل‌کلیک)
      let idemKey = sessionStorage.getItem('raha_idem');
      if (!idemKey) {
        idemKey = crypto.randomUUID();
        sessionStorage.setItem('raha_idem', idemKey);
      }

      const payload = {
        items: items.map((it) => ({
          productId: it.productId,
          size: it.size,
          color: it.color,
          quantity: it.quantity,
        })),
        couponCode: coupon?.code || '',
        note,
        idempotencyKey: idemKey,
        ...(selectedAddr && !showAddrForm
          ? { addressId: selectedAddr }
          : { address: {
              recipient: addr.recipient.trim(),
              mobile: addr.mobile.trim(),
              province: addr.province.trim(),
              city: addr.city.trim(),
              postalCode: addr.postalCode.trim(),
              line: addr.line.trim(),
            } }),
      };

      const order = await api.post('/orders', payload);

      // پاک کلید یکتا پس از موفقیت
      sessionStorage.removeItem('raha_idem');

      // ذخیره آدرس جدید برای سفارش‌های بعدی (بهترین تلاش)
      if (showAddrForm) {
        api.post('/addresses', { ...addr }).catch(() => {});
      }

      if (order.duplicate) {
        toast('این سفارش قبلاً ثبت شده بود', 'info');
      } else {
        toast('سفارش با موفقیت ثبت شد');
      }

      // هدایت به صفحه پرداخت (داخلی) یا درگاه زرین‌پال (خارجی)
      clear();
      const payUrl = order.payment?.url;
      if (payUrl?.startsWith('http')) {
        window.location.href = payUrl;
      } else if (payUrl) {
        navigate(payUrl);
      } else {
        navigate(`/payment/result?code=${order.orderCode}&status=pending`, {
          state: { paymentError: order.paymentError },
        });
      }
    } catch (err) {
      toast(err.message, 'error');
      // در صورت خطا کلید نگه داشته می‌شود تا با تلاش مجدد، سفارش تکراری ساخته نشود
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0 && !submitting) {
    return (
      <div className="page">
        <div className="container">
          <div className="page-head">
            <h1>تسویه حساب</h1>
          </div>
          <EmptyState
            icon={Ticket}
            title="سبد خرید خالی است"
            description="برای تسویه حساب ابتدا محصولی اضافه کنید"
            action="بازگشت به فروشگاه"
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
          <h1>تسویه حساب</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <Link to="/cart">سبد خرید</Link>
            <span className="sep">/</span>
            <span>تسویه حساب</span>
          </div>
        </div>

        <form className="checkout-layout" onSubmit={submitOrder}>
          <div>
            {/* ── آدرس تحویل ── */}
            <div className="checkout-box">
              <h3>
                <MapPin size={19} /> آدرس تحویل سفارش
              </h3>

              {addresses.length > 0 && !showAddrForm && (
                <div className="flex" style={{ flexDirection: 'column', gap: 10, alignItems: 'stretch' }}>
                  {addresses.map((a) => (
                    <label key={a.id} className={`saved-address ${selectedAddr === a.id ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddr === a.id}
                        onChange={() => setSelectedAddr(a.id)}
                        style={{ marginTop: 5, accentColor: 'var(--gold)' }}
                      />
                      <div>
                        <div className="addr-title">
                          {a.label || 'آدرس'} {a.isDefault && '• پیش‌فرض'}
                        </div>
                        <div className="addr-text">
                          {a.recipient} — {a.province}، {a.city}، {a.line}
                          <br />
                          کد پستی: {a.postalCode} | <span style={{ direction: 'ltr', display: 'inline-block' }}>{a.mobile}</span>
                        </div>
                      </div>
                    </label>
                  ))}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setShowAddrForm(true)}
                  >
                    <Plus size={15} /> استفاده از آدرس جدید
                  </button>
                </div>
              )}

              {showAddrForm && (
                <div className="form-grid">
                  <div className="field">
                    <label>نام گیرنده <span className="req">*</span></label>
                    <input
                      className="input"
                      value={addr.recipient}
                      onChange={(e) => setAddr({ ...addr, recipient: e.target.value })}
                      placeholder="مثال: سارا محمدی"
                    />
                    {errors.recipient && <span className="field-error">{errors.recipient}</span>}
                  </div>
                  <div className="field">
                    <label>شماره موبایل <span className="req">*</span></label>
                    <input
                      className="input"
                      dir="ltr"
                      value={addr.mobile}
                      onChange={(e) => setAddr({ ...addr, mobile: e.target.value })}
                      placeholder="09121234567"
                      style={{ textAlign: 'end' }}
                    />
                    {errors.mobile && <span className="field-error">{errors.mobile}</span>}
                  </div>
                  <div className="field">
                    <label>استان <span className="req">*</span></label>
                    <input
                      className="input"
                      value={addr.province}
                      onChange={(e) => setAddr({ ...addr, province: e.target.value })}
                      placeholder="تهران"
                    />
                    {errors.province && <span className="field-error">{errors.province}</span>}
                  </div>
                  <div className="field">
                    <label>شهر <span className="req">*</span></label>
                    <input
                      className="input"
                      value={addr.city}
                      onChange={(e) => setAddr({ ...addr, city: e.target.value })}
                      placeholder="تهران"
                    />
                    {errors.city && <span className="field-error">{errors.city}</span>}
                  </div>
                  <div className="field">
                    <label>کد پستی <span className="req">*</span></label>
                    <input
                      className="input"
                      dir="ltr"
                      value={addr.postalCode}
                      onChange={(e) => setAddr({ ...addr, postalCode: e.target.value })}
                      placeholder="1234567890"
                      maxLength={10}
                      style={{ textAlign: 'end' }}
                    />
                    {errors.postalCode && <span className="field-error">{errors.postalCode}</span>}
                  </div>
                  <div className="field">
                    <label>برچسب (اختیاری)</label>
                    <input
                      className="input"
                      value={addr.label}
                      onChange={(e) => setAddr({ ...addr, label: e.target.value })}
                      placeholder="خانه، کار..."
                    />
                  </div>
                  <div className="field full">
                    <label>نشانی کامل <span className="req">*</span></label>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 80 }}
                      value={addr.line}
                      onChange={(e) => setAddr({ ...addr, line: e.target.value })}
                      placeholder="خیابان، کوچه، پلاک، واحد..."
                    />
                    {errors.line && <span className="field-error">{errors.line}</span>}
                  </div>
                  <div className="full flex-between">
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={addr.isDefault}
                        onChange={(e) => setAddr({ ...addr, isDefault: e.target.checked })}
                      />
                      ذخیره به‌عنوان آدرس پیش‌فرض
                    </label>
                    {addresses.length > 0 && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAddrForm(false)}>
                        بازگشت به آدرس‌های ذخیره‌شده
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ── یادداشت سفارش ── */}
            <div className="checkout-box">
              <h3>
                <Pencil size={19} /> یادداشت سفارش (اختیاری)
              </h3>
              <textarea
                className="textarea"
                style={{ minHeight: 80 }}
                placeholder="اگر نکته‌ای برای ارسال سفارش دارید بنویسید..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
              />
            </div>

            {/* ── شیوه پرداخت ── */}
            <div className="checkout-box">
              <h3>
                <ShieldCheck size={19} /> شیوه پرداخت
              </h3>
              <div className="saved-address active">
                <div>
                  <div className="addr-title">پرداخت اینترنتی با درگاه زرین‌پال</div>
                  <div className="addr-text">
                    پرداخت امن با تمام کارت‌های شتابی. در حالت آزمایشی فعلی، پرداخت تستی انجام می‌شود و
                    مبلغی کسر نمی‌شود.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── خلاصه سفارش ── */}
          <aside className="summary-card">
            <h3>اقلام سفارش</h3>
            <div style={{ maxHeight: 240, overflowY: 'auto', marginBottom: 8 }}>
              {items.map((it) => (
                <div key={it.key} className="flex-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border-soft)' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-2)', flex: 1 }}>
                    {it.name} {it.size ? `(${it.size})` : ''} ×{it.quantity}
                  </span>
                  <span style={{ fontSize: 13.5, color: 'var(--cream)', fontWeight: 600 }}>
                    {formatPrice((it.discountPrice ?? it.price) * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="coupon-row" style={{ marginTop: 4 }}>
              <input
                className="input"
                placeholder="کد تخفیف"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                aria-label="کد تخفیف"
              />
              <button type="button" className="btn btn-outline btn-sm" onClick={applyCoupon}>
                بررسی
              </button>
            </div>
            {coupon && (
              <div className="form-hint" style={{ color: 'var(--success)', marginTop: 6 }}>
                ✓ کد {coupon.code} اعمال شد
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border)', marginTop: 14, paddingTop: 8 }}>
              <div className="summary-row">
                <span>قیمت کالاها</span>
                <span className="value">{formatPrice(subtotal)} تومان</span>
              </div>
              <div className="summary-row">
                <span>هزینه ارسال</span>
                <span className="value">{shipping === 0 ? 'رایگان' : `${formatPrice(shipping)} تومان`}</span>
              </div>
              {discount > 0 && (
                <div className="summary-row discount">
                  <span>تخفیف</span>
                  <span className="value">− {formatPrice(discount)} تومان</span>
                </div>
              )}
              <div className="summary-row total">
                <span>مبلغ نهایی</span>
                <span className="value">{formatPrice(total)}</span>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block mt-3" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={17} className="spinner" style={{ width: 17, height: 17, borderTopColor: '#14120c' }} /> در
                  حال ثبت سفارش...
                </>
              ) : (
                <>پرداخت و ثبت نهایی سفارش</>
              )}
            </button>
            <p className="form-hint text-center mt-2">
              با ثبت سفارش، قوانین فروشگاه را می‌پذیرید. قیمت‌ها در سرور اعتبارسنجی می‌شوند.
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
