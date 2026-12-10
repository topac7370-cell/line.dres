import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Package, ChevronLeft } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { formatPrice, formatDate, ORDER_STATUS } from '../lib/format';
import EmptyState from '../components/EmptyState';

export default function Orders() {
  useSeo('سفارش‌های من', 'تاریخچه و پیگیری سفارش‌های فروشگاه رها استور');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders')
      .then((d) => setOrders(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>سفارش‌های من</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>سفارش‌ها</span>
          </div>
        </div>

        {orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="هنوز سفارشی ثبت نکرده‌اید"
            description="اولین خرید خود را از رها استور انجام دهید"
            action="شروع خرید"
            actionTo="/shop"
          />
        ) : (
          <div className="mt-3">
            {orders.map((o) => (
              <article key={o.id} className="order-card fade-up">
                <div className="order-card__head">
                  <div>
                    <span className="order-card__code">{o.orderCode}</span>
                    <span className="text-dim" style={{ fontSize: 12.5, marginInlineStart: 12 }}>
                      {formatDate(o.createdAt, true)}
                    </span>
                    {o.isSample && (
                      <span className="badge" style={{ background: 'var(--bg-4)', color: 'var(--text-2)', marginInlineStart: 8 }}>
                        نمونه
                      </span>
                    )}
                  </div>
                  <span className={`status-badge status-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                </div>

                <div className="order-card__items">
                  {o.itemsSummary.map((s, i) => (
                    <div key={i}>• {s}</div>
                  ))}
                </div>

                <div className="order-card__foot">
                  <span>
                    مبلغ کل: <strong className="order-card__total">{formatPrice(o.total)} تومان</strong>
                  </span>
                  <Link to={`/orders/${o.orderCode}`} className="btn btn-outline btn-sm">
                    جزئیات و پیگیری <ChevronLeft size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
