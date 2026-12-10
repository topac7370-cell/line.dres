import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, Save, Loader2, MapPin, CreditCard, User } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice, formatDate, ORDER_STATUS } from '../../lib/format';
import { safeText } from '../../lib/sanitize';

const STATUS_OPTIONS = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'FAILED'];

export default function AdminOrderDetail() {
  const { id } = useParams();
  useSeo('جزئیات سفارش');
  const { toast } = useToast();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get(`/admin/orders/${id}`)
      .then((d) => {
        setOrder(d.order);
        setStatus(d.order.status);
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const changeStatus = async () => {
    if (status === order.status) return toast('وضعیت تغییری نکرده است', 'info');
    setSaving(true);
    try {
      const d = await api.patch(`/admin/orders/${id}/status`, { status });
      toast(d.message);
      load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-block">
        <div className="spinner" />
      </div>
    );
  }
  if (!order) return <div className="alert alert-error">سفارش یافت نشد</div>;

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>
          سفارش{' '}
          <span style={{ color: 'var(--gold)', direction: 'ltr', display: 'inline-block' }}>{order.orderCode}</span>
        </h1>
        <Link to="/admin/orders" className="btn btn-ghost">
          <ArrowRight size={16} /> بازگشت به لیست
        </Link>
      </div>

      <div className="grid grid-2" style={{ gap: 18, alignItems: 'start' }}>
        <div>
          <div className="panel mb-3">
            <h3>اقلام سفارش</h3>
            {order.items.map((it) => (
              <div
                key={it.id}
                className="flex-between"
                style={{ padding: '10px 0', borderBottom: '1px solid var(--border-soft)' }}
              >
                <div>
                  <div style={{ color: 'var(--cream)', fontSize: 14, fontWeight: 600 }}>{it.name}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                    {it.size && `سایز ${it.size} `}
                    {it.color && `| رنگ ${it.color} `}| {formatPrice(it.price)} تومان × {it.quantity}
                  </div>
                </div>
                <div style={{ color: 'var(--gold-2)', fontWeight: 700 }}>
                  {formatPrice(it.price * it.quantity)}
                </div>
              </div>
            ))}
            <div className="summary-row">
              <span>جمع کالاها</span>
              <span className="value">{formatPrice(order.subtotal)} تومان</span>
            </div>
            {order.discount > 0 && (
              <div className="summary-row discount">
                <span>تخفیف {safeText(order.couponCode)}</span>
                <span className="value">− {formatPrice(order.discount)} تومان</span>
              </div>
            )}
            <div className="summary-row">
              <span>ارسال</span>
              <span className="value">
                {order.shippingFee === 0 ? 'رایگان' : `${formatPrice(order.shippingFee)} تومان`}
              </span>
            </div>
            <div className="summary-row total">
              <span>مبلغ نهایی</span>
              <span className="value">{formatPrice(order.total)} تومان</span>
            </div>
          </div>

          <div className="panel">
            <h3>
              <span className="flex" style={{ gap: 8 }}>
                <MapPin size={16} color="var(--gold)" /> آدرس تحویل
              </span>
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 2.2 }}>
              <strong style={{ color: 'var(--cream)' }}>{safeText(order.recipientName)}</strong> —{' '}
              <span style={{ direction: 'ltr', display: 'inline-block' }}>{order.mobile}</span>
              <br />
              {safeText(order.province)}، {safeText(order.city)}
              <br />
              {safeText(order.addressLine)}
              <br />
              کد پستی: {order.postalCode}
            </p>
            {order.note && <div className="alert alert-info mt-2">یادداشت: {safeText(order.note)}</div>}
          </div>
        </div>

        <div>
          <div className="panel mb-3">
            <h3>تغییر وضعیت سفارش</h3>
            <div className="flex" style={{ gap: 10 }}>
              <select
                className="select grow"
                style={{ flex: 1 }}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                aria-label="وضعیت جدید"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS[s]}
                  </option>
                ))}
              </select>
              <button className="btn btn-primary" onClick={changeStatus} disabled={saving}>
                {saving ? (
                  <Loader2 size={16} style={{ animation: 'spin .8s linear infinite' }} />
                ) : (
                  <Save size={16} />
                )}{' '}
                ثبت
              </button>
            </div>
            <div className="form-hint mt-2">
              تغییر به «لغو شده» موجودی کالاها را به انبار برمی‌گرداند.
            </div>
            <div className="mt-2">
              وضعیت فعلی: <span className={`status-badge status-${order.status}`}>{ORDER_STATUS[order.status]}</span>
            </div>
          </div>

          <div className="panel mb-3">
            <h3>
              <span className="flex" style={{ gap: 8 }}>
                <User size={16} color="var(--gold)" /> خریدار
              </span>
            </h3>
            <div style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 2.1 }}>
              {order.user?.name}
              <br />
              <span style={{ direction: 'ltr', display: 'inline-block' }}>{order.user?.mobile}</span>
              {order.user?.email && (
                <>
                  <br />
                  {order.user.email}
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <h3>
              <span className="flex" style={{ gap: 8 }}>
                <CreditCard size={16} color="var(--gold)" /> تراکنش
              </span>
            </h3>
            {order.payment ? (
              <div style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 2.2 }}>
                وضعیت:{' '}
                <span
                  style={{
                    color:
                      order.payment.status === 'SUCCESS'
                        ? 'var(--success)'
                        : order.payment.status === 'FAILED'
                          ? 'var(--danger)'
                          : 'var(--warn)',
                    fontWeight: 700,
                  }}
                >
                  {order.payment.status === 'SUCCESS' ? 'موفق' : order.payment.status === 'FAILED' ? 'ناموفق' : 'در انتظار'}
                </span>
                <br />
                مبلغ: {formatPrice(order.payment.amount)} تومان
                {order.payment.refId && (
                  <>
                    <br />
                    کد رهگیری: <span style={{ direction: 'ltr', display: 'inline-block' }}>{order.payment.refId}</span>
                  </>
                )}
                <br />
                روش: {order.payment.isSandbox ? 'پرداخت تستی (sandbox)' : 'زرین‌پال واقعی'}
                <br />
                ثبت: {formatDate(order.payment.createdAt, true)}
              </div>
            ) : (
              <p className="text-dim" style={{ fontSize: 13.5 }}>
                تراکنشی ثبت نشده است
              </p>
            )}
          </div>

          <div className="form-hint mt-3">تاریخ ثبت: {formatDate(order.createdAt, true)}</div>
          {order.isSample && <div className="alert alert-warn mt-2">این سفارش جزء داده‌های نمونه است.</div>}
        </div>
      </div>
    </div>
  );
}
