import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Package,
  CheckCircle2,
  Truck,
  PackageCheck,
  Home,
  Clock,
  XCircle,
  MapPin,
  Ticket,
  CreditCard,
} from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice, formatDate, ORDER_STATUS, ORDER_STATUS_FLOW } from '../lib/format';
import { safeText } from '../lib/sanitize';

const STEP_ICONS = [Clock, CreditCard, Package, Truck, PackageCheck];

export default function OrderDetail() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useSeo(`سفارش ${code}`, 'جزئیات و پیگیری سفارش');

  const load = () => {
    api
      .get(`/orders/${code}`)
      .then((d) => setOrder(d.order))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [code]);

  const cancelOrder = async () => {
    if (!confirm('سفارش لغو شود؟ موجودی کالاها به انبار برمی‌گردد.')) return;
    setCancelling(true);
    try {
      const d = await api.post(`/orders/${code}/cancel`, {});
      toast(d.message);
      load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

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

  if (!order) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state" style={{ minHeight: '45vh' }}>
            <Package size={52} />
            <h3>سفارش یافت نشد</h3>
            <Link to="/orders" className="btn btn-primary mt-2">
              بازگشت به سفارش‌ها
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const flowIndex = ORDER_STATUS_FLOW.indexOf(order.status);
  const failed = order.status === 'FAILED' || order.status === 'CANCELLED';
  const canCancel = ['PENDING', 'PAID'].includes(order.status);

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>
            سفارش <span style={{ color: 'var(--gold)', direction: 'ltr', display: 'inline-block' }}>{order.orderCode}</span>
          </h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <Link to="/orders">سفارش‌ها</Link>
            <span className="sep">/</span>
            <span>{order.orderCode}</span>
          </div>
        </div>

        <div className="flex-between mt-3">
          <span className={`status-badge status-${order.status}`} style={{ fontSize: 14, padding: '7px 16px' }}>
            {ORDER_STATUS[order.status]}
          </span>
          <span className="text-dim" style={{ fontSize: 13.5 }}>
            ثبت: {formatDate(order.createdAt, true)}
            {order.paidAt && ` | پرداخت: ${formatDate(order.paidAt, true)}`}
          </span>
        </div>

        {/* ── خط زمانی ── */}
        {!failed && (
          <div className="timeline" aria-label="وضعیت سفارش">
            {ORDER_STATUS_FLOW.map((s, i) => (
              (() => {
                const Icon = STEP_ICONS[i];
                return (
                  <div
                    key={s}
                    className={`timeline__step ${i < flowIndex ? 'done' : ''} ${i === flowIndex ? 'current' : ''}`}
                  >
                    <div className="timeline__dot">
                      {i <= flowIndex ? <CheckCircle2 size={17} /> : Icon ? <Icon size={16} /> : null}
                    </div>
                    <span className="timeline__label">{ORDER_STATUS[s]}</span>
                  </div>
                );
              })()
            ))}
          </div>
        )}
        {failed && (
          <div className={`alert ${order.status === 'FAILED' ? 'alert-error' : 'alert-warn'} mt-3`}>
            <XCircle size={18} />
            {order.status === 'FAILED'
              ? 'پرداخت این سفارش ناموفق بود؛ در صورت کسر مبلغ از حساب، حداکثر ۷۲ ساعته بازگردانده می‌شود.'
              : 'این سفارش لغو شده است.'}
          </div>
        )}

        <div className="cart-layout mt-3" style={{ gridTemplateColumns: '1fr 340px' }}>
          <div>
            <div className="card card-pad mb-3">
              <h3 style={{ fontSize: 15, marginBottom: 14 }}>اقلام سفارش</h3>
              {order.items.map((it) => (
                <div
                  key={it.id}
                  className="flex-between"
                  style={{ padding: '11px 0', borderBottom: '1px solid var(--border-soft)' }}
                >
                  <div>
                    <div style={{ color: 'var(--cream)', fontSize: 14, fontWeight: 600 }}>{it.name}</div>
                    <div className="text-dim" style={{ fontSize: 12.5 }}>
                      {it.size && `سایز ${it.size} `}
                      {it.color && `| رنگ ${it.color} `}
                      | ×{it.quantity.toLocaleString('fa-IR')}
                    </div>
                  </div>
                  <div style={{ color: 'var(--gold-2)', fontWeight: 700, fontSize: 14.5 }}>
                    {formatPrice(it.price * it.quantity)} تومان
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-2" style={{ gap: 16 }}>
              <div className="card card-pad">
                <h3 className="flex" style={{ fontSize: 14.5, marginBottom: 12, gap: 8 }}>
                  <MapPin size={16} color="var(--gold)" /> آدرس تحویل
                </h3>
                <p style={{ fontSize: 13.5, color: 'var(--text-2)', lineHeight: 2.1 }}>
                  <strong style={{ color: 'var(--cream)' }}>{safeText(order.recipientName)}</strong>
                  <br />
                  {safeText(order.province)}، {safeText(order.city)}
                  <br />
                  {safeText(order.addressLine)}
                  <br />
                  کد پستی: {order.postalCode}
                  <br />
                  <span style={{ direction: 'ltr', display: 'inline-block' }}>{order.mobile}</span>
                </p>
              </div>

              <div className="card card-pad">
                <h3 className="flex" style={{ fontSize: 14.5, marginBottom: 12, gap: 8 }}>
                  <CreditCard size={16} color="var(--gold)" /> پرداخت
                </h3>
                <div className="summary-row">
                  <span>مبلغ کالاها</span>
                  <span className="value">{formatPrice(order.subtotal)} تومان</span>
                </div>
                {order.discount > 0 && (
                  <div className="summary-row discount">
                    <span className="flex" style={{ gap: 6 }}>
                      <Ticket size={14} /> {safeText(order.couponCode)}
                    </span>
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
                  <span>پرداخت شده</span>
                  <span className="value">{formatPrice(order.total)}</span>
                </div>
                {order.payment && (
                  <div className="form-hint mt-1">
                    وضعیت تراکنش: {order.payment.status === 'SUCCESS' ? 'موفق' : order.payment.status === 'FAILED' ? 'ناموفق' : 'در انتظار'}
                    {order.payment.refId && (
                      <>
                        {' '}
                        | کد رهگیری: <span style={{ direction: 'ltr', display: 'inline-block' }}>{order.payment.refId}</span>
                      </>
                    )}
                    {order.payment.isSandbox && <span className="text-gold"> | (پرداخت تستی)</span>}
                  </div>
                )}
              </div>
            </div>

            {order.note && (
              <div className="alert alert-info mt-3">یادداشت شما: {safeText(order.note)}</div>
            )}
          </div>

          <aside className="summary-card">
            <h3>عملیات</h3>
            {order.status === 'PENDING' && (
              <button
                className="btn btn-primary btn-block"
                onClick={() => navigate(`/payment/sandbox?code=${order.orderCode}`)}
              >
                ادامه پرداخت
              </button>
            )}
            {canCancel && (
              <button className="btn btn-danger btn-block mt-2" onClick={cancelOrder} disabled={cancelling}>
                {cancelling ? 'در حال لغو...' : 'لغو سفارش'}
              </button>
            )}
            <Link to="/orders" className="btn btn-outline btn-block mt-2">
              همه سفارش‌ها
            </Link>
            <Link to="/shop" className="btn btn-ghost btn-block mt-2">
              ادامه خرید
            </Link>
            <div className="form-hint mt-3" style={{ lineHeight: 2 }}>
              <Home size={13} style={{ verticalAlign: -2 }} /> تحویل: {formatDate(new Date(Date.now() + 3 * 86400000))}
              <br />
              در صورت نیاز با پشتیبانی تماس بگیرید.
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
