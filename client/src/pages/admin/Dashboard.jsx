import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { DollarSign, ShoppingCart, Users, Package, AlertTriangle, ArrowLeft, Flame } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { formatPrice, formatDate, ORDER_STATUS, truncate } from '../../lib/format';

export default function Dashboard() {
  useSeo('داشبورد مدیریت', 'آمار فروش و وضعیت فروشگاه');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-block">
        <div className="spinner" />
      </div>
    );
  }

  if (!stats) {
    return <div className="alert alert-error">خطا در دریافت آمار داشبورد</div>;
  }

  const maxSale = Math.max(...stats.salesByDay.map((d) => d.total), 1);

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>داشبورد مدیریت</h1>
        <Link to="/admin/reports" className="btn btn-outline btn-sm">
          گزارش کامل فروش <ArrowLeft size={15} />
        </Link>
      </div>

      {/* ── کارت‌های آماری ── */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="ic gold">
            <DollarSign size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(stats.revenue)}</div>
            <div className="lbl">درآمد کل (تومان)</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="ic green">
            <ShoppingCart size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(stats.ordersCount)}</div>
            <div className="lbl">کل سفارش‌ها ({formatPrice(stats.todayCount)} امروز)</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="ic blue">
            <Users size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(stats.customers)}</div>
            <div className="lbl">مشتریان</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="ic purple">
            <Package size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(stats.productCount)}</div>
            <div className="lbl">محصولات فعال</div>
          </div>
        </div>
      </div>

      <div className="admin-panels">
        {/* ── نمودار فروش ۱۴ روز اخیر ── */}
        <div className="panel">
          <h3>
            فروش ۱۴ روز اخیر (تومان)
            <Link to="/admin/reports" className="section__link" style={{ fontSize: 13 }}>
              جزئیات
            </Link>
          </h3>
          <div className="bars" role="img" aria-label="نمودار فروش روزانه">
            {stats.salesByDay.map((d) => (
              <div key={d.day} className="bar-col" title={`${d.label}: ${formatPrice(d.total)} تومان`}>
                <span className="bar-val">{d.total > 0 ? Math.round(d.total / 1000000).toLocaleString('fa-IR') : ''}</span>
                <div className="bar" style={{ height: `${Math.max(3, (d.total / maxSale) * 100)}%` }} />
                <span className="bar-label">{d.label}</span>
              </div>
            ))}
          </div>
          <div className="form-hint mt-2">ارزش هر بخش بر حسب میلیون تومان</div>
        </div>

        {/* ── موجودی کم ── */}
        <div className="panel">
          <h3>
            <span className="flex" style={{ gap: 8 }}>
              <AlertTriangle size={17} color="var(--warn)" /> کمبود موجودی
            </span>
            <Link to="/admin/inventory" className="section__link" style={{ fontSize: 13 }}>
              انبار
            </Link>
          </h3>
          {stats.lowStock.length === 0 && (
            <p className="text-dim" style={{ fontSize: 13.5 }}>
              همه محصولات موجودی کافی دارند ✓
            </p>
          )}
          {stats.lowStock.map((p) => (
            <div key={p.id} className="low-stock-item">
              <img src={p.images?.[0] || ''} alt="" />
              <span className="nm">{truncate(p.name, 32)}</span>
              <span className="qty">{formatPrice(p.stock)} عدد</span>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-panels mt-3">
        {/* ── آخرین سفارش‌ها ── */}
        <div className="panel">
          <h3>
            آخرین سفارش‌ها
            <Link to="/admin/orders" className="section__link" style={{ fontSize: 13 }}>
              همه سفارش‌ها
            </Link>
          </h3>
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="table" style={{ minWidth: 480 }}>
              <thead>
                <tr>
                  <th>کد سفارش</th>
                  <th>مشتری</th>
                  <th>مبلغ</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/admin/orders/${o.id}`} style={{ color: 'var(--gold)', direction: 'ltr', display: 'inline-block' }}>
                        {o.orderCode}
                      </Link>
                    </td>
                    <td>{o.customer}</td>
                    <td>{formatPrice(o.total)}</td>
                    <td>
                      <span className={`status-badge status-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── پرفروش‌ها ── */}
        <div className="panel">
          <h3>
            <span className="flex" style={{ gap: 8 }}>
              <Flame size={17} color="var(--gold)" /> پرفروش‌ترین‌ها
            </span>
          </h3>
          {stats.topProducts.map((p, i) => (
            <div key={p.id} className="low-stock-item">
              <span style={{ color: 'var(--gold)', fontWeight: 800, width: 20 }}>{i + 1}.</span>
              <img src={p.images?.[0] || ''} alt="" />
              <span className="nm">{truncate(p.name, 34)}</span>
              <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: 13 }}>
                {formatPrice(p.soldCount)} فروش
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
