import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Search, Eye } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice, formatDate, ORDER_STATUS } from '../../lib/format';
import Pagination from '../../components/Pagination';

const STATUSES = [
  { value: 'ALL', label: 'همه وضعیت‌ها' },
  { value: 'PENDING', label: 'در انتظار پرداخت' },
  { value: 'PAID', label: 'پرداخت شده' },
  { value: 'PROCESSING', label: 'در حال آماده‌سازی' },
  { value: 'SHIPPED', label: 'ارسال شده' },
  { value: 'DELIVERED', label: 'تحویل داده شده' },
  { value: 'CANCELLED', label: 'لغو شده' },
  { value: 'FAILED', label: 'ناموفق' },
];

export default function AdminOrders() {
  useSeo('مدیریت سفارش‌ها');
  const { toast } = useToast();
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/orders', { page: String(page), status, search: q || undefined })
      .then(setData)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [page, status, q]);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>مدیریت سفارش‌ها</h1>
        <span className="text-dim" style={{ fontSize: 14 }}>
          {formatPrice(data.total)} سفارش
        </span>
      </div>

      <div className="toolbar">
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              insetInlineStart: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-3)',
            }}
          />
          <input
            className="input"
            style={{ paddingInlineStart: 38, minWidth: 240 }}
            placeholder="کد سفارش، نام یا موبایل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="جستجوی سفارش"
          />
        </div>
        <select
          className="select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="فیلتر وضعیت"
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>کد سفارش</th>
              <th>مشتری</th>
              <th>اقلام</th>
              <th>مبلغ</th>
              <th>وضعیت</th>
              <th>تاریخ</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 40 }}>
                  <div className="spinner" />
                </td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 40 }}>
                  سفارشی پیدا نشد
                </td>
              </tr>
            ) : (
              data.items.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link
                      to={`/admin/orders/${o.id}`}
                      style={{ color: 'var(--gold)', direction: 'ltr', display: 'inline-block', fontWeight: 700 }}
                    >
                      {o.orderCode}
                    </Link>
                    {o.isSample && (
                      <span className="badge" style={{ background: 'var(--bg-4)', color: 'var(--text-2)', marginInlineStart: 6 }}>
                        نمونه
                      </span>
                    )}
                  </td>
                  <td>
                    <div style={{ color: 'var(--cream)' }}>{o.user?.name}</div>
                    <div style={{ fontSize: 12, direction: 'ltr', textAlign: 'end' }}>{o.user?.mobile}</div>
                  </td>
                  <td style={{ maxWidth: 200 }}>
                    <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {o.items?.map((i) => i.name).join('، ')}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{o.items?.length} قلم</div>
                  </td>
                  <td style={{ color: 'var(--gold)', fontWeight: 700 }}>{formatPrice(o.total)}</td>
                  <td>
                    <span className={`status-badge status-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                    {o.isSample && <span className="status-badge status-PENDING" title="سفارش نمونه (seed) — در آمار فروش لحاظ نمی‌شود">نمونه</span>}
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDate(o.createdAt, true)}</td>
                  <td>
                    <Link to={`/admin/orders/${o.id}`} className="btn btn-outline btn-sm">
                      <Eye size={14} /> جزئیات
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}
