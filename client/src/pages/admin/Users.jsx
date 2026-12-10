import { useEffect, useState } from 'react';
import { Search, ShieldCheck, ShieldOff, Ban, Check } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatPrice, formatDate } from '../../lib/format';
import Pagination from '../../components/Pagination';

export default function AdminUsers() {
  useSeo('مدیریت کاربران');
  const { toast } = useToast();
  const { user: me } = useAuth();
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/users', { page: String(page), search: q || undefined })
      .then(setData)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [page, q]);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const patch = async (id, payload, msg) => {
    try {
      const d = await api.patch(`/admin/users/${id}`, payload);
      toast(d.message || msg);
      setData((prev) => ({
        ...prev,
        items: prev.items.map((u) => (u.id === id ? { ...u, ...d.user } : u)),
      }));
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>مدیریت کاربران</h1>
        <span className="text-dim" style={{ fontSize: 14 }}>
          {formatPrice(data.total)} کاربر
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
            style={{ paddingInlineStart: 38, minWidth: 250 }}
            placeholder="نام، موبایل یا ایمیل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="جستجوی کاربر"
          />
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>نام</th>
              <th>موبایل</th>
              <th>ایمیل</th>
              <th>نقش</th>
              <th>سفارش‌ها</th>
              <th>تاریخ عضویت</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 40 }}>
                  <div className="spinner" />
                </td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 40 }}>
                  کاربری پیدا نشد
                </td>
              </tr>
            ) : (
              data.items.map((u) => (
                <tr key={u.id}>
                  <td style={{ color: 'var(--cream)', fontWeight: 600 }}>
                    {u.name}
                    {u.id === me?.id && (
                      <span className="badge badge-feature" style={{ marginInlineStart: 6 }}>
                        شما
                      </span>
                    )}
                  </td>
                  <td dir="ltr" style={{ textAlign: 'end' }}>{u.mobile}</td>
                  <td dir="ltr" style={{ textAlign: 'end', fontSize: 12.5 }}>{u.email || '—'}</td>
                  <td>
                    <span className={`status-badge ${u.role === 'ADMIN' ? 'status-SHIPPED' : 'status-PROCESSING'}`}>
                      {u.role === 'ADMIN' ? 'مدیر' : 'مشتری'}
                    </span>
                  </td>
                  <td>{formatPrice(u._count?.orders || 0)}</td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDate(u.createdAt)}</td>
                  <td>
                    <span className={`status-badge ${u.isActive ? 'status-PAID' : 'status-FAILED'}`}>
                      {u.isActive ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td>
                    <div className="flex" style={{ gap: 6 }}>
                      <button
                        className="btn btn-outline btn-sm"
                        disabled={u.id === me?.id}
                        onClick={() =>
                          patch(
                            u.id,
                            { role: u.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN' },
                            u.role === 'ADMIN' ? 'به مشتری تغییر کرد' : 'مدیر شد'
                          )
                        }
                        title={u.role === 'ADMIN' ? 'حذف مدیریت' : 'ارتقا به مدیر'}
                      >
                        {u.role === 'ADMIN' ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        disabled={u.id === me?.id}
                        onClick={() =>
                          patch(
                            u.id,
                            { isActive: !u.isActive },
                            u.isActive ? 'کاربر غیرفعال شد' : 'کاربر فعال شد'
                          )
                        }
                      >
                        {u.isActive ? <Ban size={14} /> : <Check size={14} />}
                      </button>
                    </div>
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
