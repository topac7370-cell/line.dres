import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Receipt, ShoppingCart } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice, truncate } from '../../lib/format';

const toInput = (d) => new Date(d).toISOString().slice(0, 10);

export default function AdminReports() {
  useSeo('گزارش فروش');
  const { toast } = useToast();
  const [from, setFrom] = useState(toInput(Date.now() - 30 * 86400000));
  const [to, setTo] = useState(toInput(Date.now()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = (f = from, t = to) => {
    setLoading(true);
    api
      .get('/admin/reports', { from: f, to: t })
      .then(setReport)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apply = (e) => {
    e.preventDefault();
    if (new Date(from) > new Date(to)) return toast('تاریخ شروع باید قبل از پایان باشد', 'error');
    load(from, to);
  };

  const maxDay = report ? Math.max(...report.byDay.map((d) => d.revenue), 1) : 1;

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>گزارش فروش</h1>
      </div>

      <form className="toolbar" onSubmit={apply}>
        <div className="field" style={{ minWidth: 170 }}>
          <label style={{ fontSize: 12 }}>از تاریخ</label>
          <input
            className="input"
            type="date"
            dir="ltr"
            style={{ textAlign: 'end' }}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="field" style={{ minWidth: 170 }}>
          <label style={{ fontSize: 12 }}>تا تاریخ</label>
          <input
            className="input"
            type="date"
            dir="ltr"
            style={{ textAlign: 'end' }}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <button className="btn btn-primary" style={{ alignSelf: 'flex-end' }} disabled={loading}>
          <BarChart3 size={16} /> نمایش گزارش
        </button>
      </form>

      {loading && !report ? (
        <div className="loading-block">
          <div className="spinner" />
        </div>
      ) : report ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="ic gold">
                <TrendingUp size={23} />
              </div>
              <div>
                <div className="val">{formatPrice(report.totalRevenue)}</div>
                <div className="lbl">درآمد خالص (تومان)</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="ic green">
                <ShoppingCart size={23} />
              </div>
              <div>
                <div className="val">{formatPrice(report.ordersCount)}</div>
                <div className="lbl">سفارش موفق</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="ic blue">
                <Receipt size={23} />
              </div>
              <div>
                <div className="val">{formatPrice(report.avgOrder)}</div>
                <div className="lbl">میانگین هر سفارش (تومان)</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="ic purple">
                <TrendingUp size={23} />
              </div>
              <div>
                <div className="val">{formatPrice(report.totalDiscount)}</div>
                <div className="lbl">مجموع تخفیف‌ها (تومان)</div>
              </div>
            </div>
          </div>

          <div className="admin-panels">
            <div className="panel">
              <h3>درآمد روزانه</h3>
              {report.byDay.length === 0 ? (
                <p className="text-dim" style={{ fontSize: 13.5 }}>
                  در این بازه زمانی فروشی ثبت نشده است.
                </p>
              ) : (
                <div className="bars" role="img" aria-label="نمودار درآمد روزانه">
                  {report.byDay.map((d) => (
                    <div
                      key={d.day}
                      className="bar-col"
                      title={`${d.day}: ${formatPrice(d.revenue)} تومان (${d.count} سفارش)`}
                    >
                      <span className="bar-val">
                        {d.revenue > 0 ? Math.round(d.revenue / 1000000).toLocaleString('fa-IR') : ''}
                      </span>
                      <div
                        className="bar"
                        style={{ height: `${Math.max(3, (d.revenue / maxDay) * 100)}%` }}
                      />
                      <span className="bar-label">{d.day.slice(5).replace('-', '/')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="panel">
              <h3>کالاهای پرفروش (بر اساس تعداد)</h3>
              {report.topProducts.length === 0 ? (
                <p className="text-dim" style={{ fontSize: 13.5 }}>
                  داده‌ای موجود نیست.
                </p>
              ) : (
                report.topProducts.map((p, i) => (
                  <div key={p.name} className="low-stock-item">
                    <span style={{ color: 'var(--gold)', fontWeight: 800, width: 22 }}>{i + 1}.</span>
                    <span className="nm">{truncate(p.name, 42)}</span>
                    <span style={{ color: 'var(--success)', fontWeight: 700 }}>
                      {formatPrice(p.qty)} عدد
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="alert alert-error">خطا در دریافت گزارش</div>
      )}
    </div>
  );
}
