import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Save, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice } from '../../lib/format';

const empty = { name: '', slug: '', gender: 'UNISEX', description: '', image: '', isActive: true, sortOrder: 0 };

export default function AdminCategories() {
  useSeo('مدیریت دسته‌بندی‌ها');
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/admin/categories')
      .then((d) => setItems(d.items || []))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const startEdit = (c) => {
    setForm({
      name: c.name,
      slug: c.slug,
      gender: c.gender,
      description: c.description || '',
      image: c.image || '',
      isActive: c.isActive,
      sortOrder: c.sortOrder,
    });
    setEditingId(c.id);
    setShowForm(true);
  };

  const reset = () => {
    setForm(empty);
    setEditingId(null);
    setShowForm(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast('نام دسته‌بندی را وارد کنید', 'error');
    setSaving(true);
    try {
      const d = editingId
        ? await api.put(`/admin/categories/${editingId}`, form)
        : await api.post('/admin/categories', form);
      toast(d.message);
      reset();
      load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!confirm(`دسته‌بندی «${c.name}» حذف شود؟`)) return;
    try {
      const d = await api.del(`/admin/categories/${c.id}`);
      toast(d.message);
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const GENDERS = { WOMEN: 'زنانه', MEN: 'مردانه', UNISEX: 'عمومی' };

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>مدیریت دسته‌بندی‌ها</h1>
        <button className="btn btn-primary" onClick={() => (showForm ? reset() : setShowForm(true))}>
          {showForm ? <X size={17} /> : <Plus size={17} />} {showForm ? 'بستن فرم' : 'دسته جدید'}
        </button>
      </div>

      {showForm && (
        <div className="panel mb-3 fade-up">
          <h3>{editingId ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید'}</h3>
          <form onSubmit={submit} className="form-grid">
            <div className="field">
              <label>نام *</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="field">
              <label>اسلاگ (اختیاری — انگلیسی)</label>
              <input
                className="input"
                dir="ltr"
                style={{ textAlign: 'end' }}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="women"
                disabled={!!editingId}
              />
            </div>
            <div className="field">
              <label>جنسیت</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="WOMEN">زنانه</option>
                <option value="MEN">مردانه</option>
                <option value="UNISEX">عمومی</option>
              </select>
            </div>
            <div className="field">
              <label>ترتیب نمایش</label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
              />
            </div>
            <div className="field full">
              <label>توضیحات</label>
              <textarea
                className="textarea"
                style={{ minHeight: 70 }}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                maxLength={500}
              />
            </div>
            <div className="field full">
              <label>URL تصویر</label>
              <input
                className="input"
                dir="ltr"
                style={{ textAlign: 'end' }}
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="/images/categories/women.jpg"
              />
            </div>
            <div className="full flex-between">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                فعال
              </label>
              <div className="flex">
                <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
                  انصراف
                </button>
                <button className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={15} style={{ animation: 'spin .8s linear infinite' }} /> : <Save size={15} />}{' '}
                  ذخیره
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>نام</th>
              <th>اسلاگ</th>
              <th>جنسیت</th>
              <th>تعداد محصول</th>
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
            ) : (
              items.map((c) => (
                <tr key={c.id}>
                  <td style={{ color: 'var(--cream)', fontWeight: 600 }}>{c.name}</td>
                  <td dir="ltr" style={{ textAlign: 'end' }}>{c.slug}</td>
                  <td>{GENDERS[c.gender]}</td>
                  <td>{formatPrice(c.productCount)}</td>
                  <td>
                    <span className={`status-badge ${c.isActive ? 'status-PAID' : 'status-CANCELLED'}`}>
                      {c.isActive ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td>
                    <div className="flex" style={{ gap: 6 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => startEdit(c)}>
                        <Pencil size={14} /> ویرایش
                      </button>
                      <button className="remove-btn" onClick={() => remove(c)} aria-label="حذف">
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
    </div>
  );
}
