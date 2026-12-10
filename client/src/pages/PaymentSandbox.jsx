import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Lock, CheckCircle2, XCircle, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice } from '../lib/format';

/**
 * صفحه درگاه پرداخت آزمایشی (حالت sandbox)
 * فقط زمانی که PAYMENT_MODE=sandbox باشد در دسترس است و
 * نقش درگاه واقعی زرین‌پال را برای تست فروشگاه بازی می‌کند.
 */
export default function PaymentSandbox() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const [orderInfo, setOrderInfo] = useState(null);
  const [busy, setBusy] = useState(false);

  useSeo('درگاه پرداخت تستی', 'پرداخت آزمایشی رها استور');

  useEffect(() => {
    if (!code || authLoading) return;
    if (!user) {
      navigate('/login', { state: { from: `/payment/sandbox?code=${code}` } });
      return;
    }
    api
      .get(`/payments/${code}/status`)
      .then((d) => {
        if (d.orderStatus !== 'PENDING') {
          // سفارش قبلاً نهایی شده → هدایت به نتیجه
          navigate(`/payment/result?code=${code}&status=${d.orderStatus === 'PAID' ? 'success' : 'failed'}`, {
            replace: true,
          });
          return;
        }
        setOrderInfo(d);
      })
      .catch((e) => {
        toast(e.message, 'error');
        navigate('/cart', { replace: true });
      });
  }, [code, user, authLoading, navigate, toast]);

  const pay = async (success) => {
    setBusy(true);
    try {
      const d = await api.post('/payments/sandbox/verify', { code, success });
      navigate(`/payment/result?code=${d.orderCode}&status=${d.status}`, { replace: true });
    } catch (err) {
      toast(err.message, 'error');
      setBusy(false);
    }
  };

  if (!code) {
    return (
      <div className="result-page">
        <div>
          <div className="result-icon failed">
            <XCircle size={48} />
          </div>
          <h1>شناسه پرداخت یافت نشد</h1>
          <Link to="/cart" className="btn btn-primary mt-3">
            بازگشت به سبد خرید
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page" style={{ minHeight: '100vh' }}>
      <div className="sandbox-card fade-up">
        <div className="lock">
          <Lock size={30} />
        </div>
        <h1>درگاه پرداخت امن رها استور</h1>
        <p className="text-dim mt-1" style={{ fontSize: 13.5 }}>
          حالت آزمایشی زرین‌پال — مبلغی کسر نمی‌شود
        </p>

        <div className="sandbox-amount">
          {orderInfo ? `${formatPrice(orderInfo.total)} تومان` : '...'}
        </div>

        <div className="text-dim" style={{ fontSize: 13 }}>
          کد سفارش: <span style={{ direction: 'ltr', display: 'inline-block', color: 'var(--cream)' }}>{code}</span>
        </div>

        <div className="sandbox-actions">
          <button className="btn btn-success btn-lg" onClick={() => pay(true)} disabled={busy || !orderInfo}>
            {busy ? (
              <Loader2 size={17} style={{ animation: 'spin 0.8s linear infinite' }} />
            ) : (
              <CheckCircle2 size={17} />
            )}
            پرداخت موفق (تست)
          </button>
          <button
            className="btn btn-danger btn-lg"
            onClick={() => pay(false)}
            disabled={busy || !orderInfo}
          >
            <XCircle size={17} /> پرداخت ناموفق (تست)
          </button>
        </div>

        <div className="sandbox-note">
          <ShieldCheck size={14} style={{ verticalAlign: -2, color: 'var(--gold)' }} /> این صفحه فقط در
          حالت <strong>آزمایشی</strong> فعال است. برای پرداخت واقعی، کلید پذیرنده زرین‌پال را در فایل
          <code> .env </code> تنظیم و <code>PAYMENT_MODE=live</code> کنید.
        </div>

        <Link to="/orders" className="btn btn-ghost mt-3">
          انصراف و بازگشت
        </Link>
      </div>
    </div>
  );
}
