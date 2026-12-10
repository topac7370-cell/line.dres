import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Package, Home, RefreshCcw, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { formatPrice, ORDER_STATUS } from '../lib/format';

/**
 * صفحه نتیجه پرداخت (موفق / ناموفق / در انتظار)
 * وضعیت از سرور خوانده می‌شود؛ کاربر نمی‌تواند نتیجه را دستکاری کند.
 */
export default function PaymentResult() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const code = searchParams.get('code');
  const statusParam = searchParams.get('status');

  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(!!code);

  useSeo('نتیجه پرداخت', 'نتیجه پرداخت سفارش در رها استور');

  useEffect(() => {
    if (!code) return;
    let alive = true;
    api
      .get(`/payments/${code}/status`)
      .then((d) => alive && setInfo(d))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [code]);

  // نتیجه نهایی: اول وضعیت واقعی سرور، بعد پارامتر URL
  const serverStatus = info?.orderStatus;
  const effective =
    serverStatus === 'PAID'
      ? 'success'
      : serverStatus === 'FAILED'
        ? 'failed'
        : statusParam === 'success'
          ? 'success'
          : statusParam === 'failed'
            ? 'failed'
            : 'pending';

  const paymentError = location.state?.paymentError;

  if (loading) {
    return (
      <div className="result-page">
        <div>
          <div className="spinner" style={{ margin: '0 auto 18px' }} />
          <p className="text-dim">در حال بررسی وضعیت پرداخت...</p>
        </div>
      </div>
    );
  }

  if (effective === 'pending' && !code) {
    return (
      <div className="result-page">
        <div>
          <div className="result-icon failed">
            <XCircle size={48} />
          </div>
          <h1>پرداخت انجام نشد</h1>
          <p className="desc">
            {paymentError ||
              'درخواست پرداخت معتبر نبود. اگر سفارشی ثبت کرده‌اید، از بخش «سفارش‌های من» آن را پیگیری کنید.'}
          </p>
          <div className="result-actions">
            <Link to="/orders" className="btn btn-primary">
              سفارش‌های من
            </Link>
            <Link to="/" className="btn btn-outline">
              <Home size={16} /> صفحه اصلی
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="result-page">
      <div className="fade-up">
        {effective === 'success' ? (
          <>
            <div className="result-icon success">
              <CheckCircle2 size={52} />
            </div>
            <h1>پرداخت با موفقیت انجام شد</h1>
            <p className="desc">
              سفارش شما با موفقیت ثبت و پرداخت آن تأیید شد. هماهنگی‌های ارسال به‌زودی انجام می‌شود و
              از طریق پیامک اطلاع‌رسانی خواهد شد.
            </p>
          </>
        ) : effective === 'failed' ? (
          <>
            <div className="result-icon failed">
              <XCircle size={52} />
            </div>
            <h1>پرداخت ناموفق بود</h1>
            <p className="desc">
              متأسفانه پرداخت شما تکمیل نشد. می‌توانید دوباره تلاش کنید یا سفارش را از بخش سفارش‌ها
              پیگیری کنید. مبلغ کسرشده حداکثر ۷۲ ساعته بازگردانده می‌شود.
            </p>
          </>
        ) : (
          <>
            <div className="result-icon" style={{ background: 'var(--warn-bg)', color: 'var(--warn)', border: '3px solid var(--warn)' }}>
              <Loader2 size={48} style={{ animation: 'spin 1s linear infinite' }} />
            </div>
            <h1>در انتظار پرداخت</h1>
            <p className="desc">سفارش شما ثبت شده و در انتظار تکمیل پرداخت است.</p>
          </>
        )}

        <div className="result-meta">
          {code && (
            <span>
              کد سفارش: <strong>{code}</strong>
            </span>
          )}
          {info && (
            <>
              <span>
                مبلغ: <strong>{formatPrice(info.total)} تومان</strong>
              </span>
              <span>
                وضعیت: <strong style={{ color: 'var(--gold)' }}>{ORDER_STATUS[info.orderStatus] || info.orderStatus}</strong>
              </span>
              {info.refId && (
                <span>
                  کد رهگیری: <strong>{info.refId}</strong>
                </span>
              )}
              {info.isSandbox && <span className="text-gold">(پرداخت تستی — مبلغی کسر نشده)</span>}
            </>
          )}
        </div>

        <div className="result-actions">
          {code && (
            <Link to={`/orders/${code}`} className="btn btn-primary">
              <Package size={16} /> پیگیری سفارش
            </Link>
          )}
          <Link to="/shop" className="btn btn-outline">
            <RefreshCcw size={16} /> ادامه خرید
          </Link>
          <Link to="/" className="btn btn-ghost">
            <Home size={16} /> صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}
