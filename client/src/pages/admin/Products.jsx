import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice } from '../../lib/format';
import Pagination from '../../components/Pagination';

export default function AdminProducts() {
  useSeo('مدیریت محصولات', 'افزودن، ویرایش و حذف محصولات');
  const { toast } = useToast();
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/admin/products', { page: String(page), search: q || undefined })
      .then(setData)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page, q]);
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const remove = async (p) => {
    if (!confirm(`محصول «${p.name}» حذف شود؟`)) return;
    try {
      const d = await api.del(`/admin/products/${p.id}`);
      toast(d.message);
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>مدیریت محصولات</h1>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus size={17} /> افزودن محصول جدید
        </Link>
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
            style={{ paddingInlineStart: 38, minWidth: 260 }}
            placeholder="جستجوی نام یا برند..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="جستجوی محصول"
          />
        </div>
        <span className="text-dim" style={{ fontSize: 13.5 }}>
          {formatPrice(data.total)} محصول
        </span>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>محصول</th>
              <th>دسته</th>
              <th>قیمت</th>
              <th>موجودی</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>
                  <div className="spinner" />
                </td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>
                  محصولی پیدا نشد
                </td>
              </tr>
            ) : (
              data.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex" style={{ gap: 12 }}>
                      <img className="thumb" src={p.images?.[0] || ''} alt="" />
                      <div>
                        <div style={{ color: 'var(--cream)', fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{p.brand || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category?.name}</td>
                  <td>
                    <div style={{ color: 'var(--gold)', fontWeight: 700 }}>
                      {formatPrice(p.discountPrice ?? p.price)}
                    </div>
                    {p.discountPrice && (
                      <div className="price-old" style={{ fontSize: 11.5 }}>
                        {formatPrice(p.price)}
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      style={{
                        color: p.stock <= 5 ? 'var(--danger)' : p.stock <= 15 ? 'var(--warn)' : 'var(--success)',
                        fontWeight: 700,
                      }}
                    >
                      {formatPrice(p.stock)}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${p.isActive ? 'status-PAID' : 'status-CANCELLED'}`}>
                      {p.isActive ? (
                        <>
                          <Eye size={12} /> فعال
                        </>
                      ) : (
                        <>
                          <EyeOff size={12} /> غیرفعال
                        </>
                      )}
                    </span>
                  </td>
                  <td>
                    <div className="flex" style={{ gap: 6 }}>
                      <Link to={`/admin/products/${p.id}`} className="btn btn-outline btn-sm">
                        <Pencil size={14} /> ویرایش
                      </Link>
                      <button className="remove-btn" onClick={() => remove(p)} aria-label="حذف">
                        <Trash2 size={16} />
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
