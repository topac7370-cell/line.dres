import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, Pencil } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice, truncate } from '../../lib/format';

export default function AdminInventory() {
  useSeo('موجودی انبار');
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [totalValue, setTotalValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api
      .get('/admin/inventory')
      .then((d) => {
        setItems(d.items || []);
        setTotalValue(d.totalValue || 0);
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((p) => {
    if (filter === 'low') return p.stock <= 5;
    if (filter === 'out') return p.stock === 0;
    return true;
  });

  const totalUnits = items.reduce((s, p) => s + p.stock, 0);

  if (loading) {
    return (
      <div className="loading-block">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>موجودی انبار</h1>
        <Link to="/admin/products" className="btn btn-outline btn-sm">
          مدیریت محصولات
        </Link>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="stat-card">
          <div className="ic gold">
            <Boxes size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(totalUnits)}</div>
            <div className="lbl">کل واحد موجود</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="ic green">
            <Boxes size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(totalValue)}</div>
            <div className="lbl">ارزش ریالی انبار (تومان)</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="ic purple">
            <Boxes size={23} />
          </div>
          <div>
            <div className="val">{formatPrice(items.filter((p) => p.stock <= 5).length)}</div>
            <div className="lbl">کالای کم‌موجود (≤۵)</div>
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="flex" style={{ gap: 8 }}>
          {[
            { v: 'all', l: 'همه' },
            { v: 'low', l: 'کم‌موجود' },
            { v: 'out', l: 'ناموجود' },
          ].map((f) => (
            <button key={f.v} className={`chip ${filter === f.v ? 'active' : ''}`} onClick={() => setFilter(f.v)}>
              {f.l}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>محصول</th>
              <th>دسته</th>
              <th>قیمت واحد</th>
              <th>موجودی</th>
              <th>فروش رفته</th>
              <th>ارزش موجودی</th>
              <th>وضعیت</th>
              <th>ویرایش</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 40 }}>
                  موردی یافت نشد
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex" style={{ gap: 12 }}>
                      <img className="thumb" src={p.images?.[0] || ''} alt="" />
                      <div style={{ color: 'var(--cream)', fontWeight: 600, maxWidth: 220 }}>
                        {truncate(p.name, 40)}
                      </div>
                    </div>
                  </td>
                  <td>{p.category?.name}</td>
                  <td>{formatPrice(p.discountPrice ?? p.price)}</td>
                  <td>
                    <strong
                      style={{
                        color: p.stock === 0 ? 'var(--danger)' : p.stock <= 5 ? 'var(--warn)' : 'var(--success)',
                        fontSize: 15,
                      }}
                    >
                      {formatPrice(p.stock)}
                    </strong>
                  </td>
                  <td>{formatPrice(p.soldCount)}</td>
                  <td>{formatPrice(p.stock * (p.discountPrice ?? p.price))}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        p.stock === 0 ? 'status-FAILED' : p.stock <= 5 ? 'status-PENDING' : 'status-PAID'
                      }`}
                    >
                      {p.stock === 0 ? 'ناموجود' : p.stock <= 5 ? 'کم' : 'مناسب'}
                    </span>
                  </td>
                  <td>
                    <Link to={`/admin/products/${p.id}`} className="btn btn-outline btn-sm">
                      <Pencil size={14} />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
