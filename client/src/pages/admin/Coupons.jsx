import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Save, Loader2, Ticket } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice, formatDate } from '../../lib/format';

const empty = {
  code: '',
  type: 'PERCENT',
  value: '',
  minOrder: '0',
  maxUses: '',
  expiresAt: '',
  isActive: true,
};

export default function AdminCoupons() {
  useSeo('مدیریت کد تخفیف‌ها');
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
      .get('/admin/coupons')
      .then((d) => setItems(d.items || []))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const startEdit = (c) => {
    setForm({
      code: c.code,
      type: c.type,
      value: String(c.value),
      minOrder: String(c.minOrder),
      maxUses: c.maxUses != null ? String(c.maxUses) : '',
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
      isActive: c.isActive,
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
    if (form.code.trim().length < 3) return toast('کد تخفیف حداقل ۳ حرف باشد', 'error');
    const value = Number(form.value);
    if (!Number.isFinite(value) || value < 1) return toast('مقدار تخفیف معتبر نیست', 'error');
    if (form.type === 'PERCENT' && value > 100) return toast('درصد نمی‌تواند بیش از ۱۰۰ باشد', 'error');

    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        type: form.type,
        value,
        minOrder: Number(form.minOrder) || 0,
        maxUses: form.maxUses === '' ? null : Number(form.maxUses),
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        isActive: form.isActive,
      };
      const d = editingId
        ? await api.put(`/admin/coupons/${editingId}`, payload)
        : await api.post('/admin/coupons', payload);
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
    if (!confirm(`کد تخفیف «${c.code}» حذف شود؟`)) return;
    try {
      const d = await api.del(`/admin/coupons/${c.id}`);
      toast(d.message);
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>مدیریت کد تخفیف‌ها</h1>
        <button className="btn btn-primary" onClick={() => (showForm ? reset() : setShowForm(true))}>
          {showForm ? <X size={17} /> : <Plus size={17} />} {showForm ? 'بستن' : 'کد جدید'}
        </button>
      </div>

      {showForm && (
        <div className="panel mb-3 fade-up">
          <h3>{editingId ? 'ویرایش کد تخفیف' : 'کد تخفیف جدید'}</h3>
          <form onSubmit={submit} className="form-grid">
            <div className="field">
              <label>کد تخفیف *</label>
              <input
                className="input"
                dir="ltr"
                style={{ textAlign: 'end', textTransform: 'uppercase' }}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="OFF10"
                required
                disabled={!!editingId}
              />
            </div>
            <div className="field">
              <label>نوع</label>
              <select
                className="select"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="PERCENT">درصدی (%)</option>
                <option value="AMOUNT">مبلغ ثابت (تومان)</option>
              </select>
            </div>
            <div className="field">
              <label>{form.type === 'PERCENT' ? 'درصد تخفیف' : 'مبلغ تخفیف (تومان)'} *</label>
              <input
                className="input"
                type="number"
                min="1"
                max={form.type === 'PERCENT' ? 100 : undefined}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>حداقل مبلغ سفارش (تومان)</label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.minOrder}
                onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
              />
            </div>
            <div className="field">
              <label>سقف استفاده (خالی = نامحدود)</label>
              <input
                className="input"
                type="number"
                min="1"
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              />
            </div>
            <div className="field">
              <label>تاریخ انقضا (خالی = بدون انقضا)</label>
              <input
                className="input"
                type="date"
                dir="ltr"
                style={{ textAlign: 'end' }}
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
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
              <th>کد</th>
              <th>نوع</th>
              <th>مقدار</th>
              <th>حداقل سفارش</th>
              <th>مصرف</th>
              <th>انقضا</th>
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
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 40 }}>
                  <Ticket size={34} style={{ opacity: 0.4, margin: '0 auto 10px' }} />
                  کد تخفیفی ثبت نشده
                </td>
              </tr>
            ) : (
              items.map((c) => {
                const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                const usedUp = c.maxUses != null && c.usedCount >= c.maxUses;
                return (
                  <tr key={c.id}>
                    <td dir="ltr" style={{ textAlign: 'end', color: 'var(--gold)', fontWeight: 800 }}>
                      {c.code}
                    </td>
                    <td>{c.type === 'PERCENT' ? 'درصدی' : 'مبلغ ثابت'}</td>
                    <td style={{ color: 'var(--cream)', fontWeight: 700 }}>
                      {c.type === 'PERCENT' ? `٪${formatPrice(c.value)}` : `${formatPrice(c.value)} تومان`}
                    </td>
                    <td>{formatPrice(c.minOrder)}</td>
                    <td>
                      {formatPrice(c.usedCount)}
                      {c.maxUses != null && ` / ${formatPrice(c.maxUses)}`}
                    </td>
                    <td style={{ fontSize: 12.5 }}>{c.expiresAt ? formatDate(c.expiresAt) : 'بدون انقضا'}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          !c.isActive || expired || usedUp ? 'status-CANCELLED' : 'status-PAID'
                        }`}
                      >
                        {!c.isActive ? 'غیرفعال' : expired ? 'منقضی' : usedUp ? 'تمام شده' : 'فعال'}
                      </span>
                    </td>
                    <td>
                      <div className="flex" style={{ gap: 6 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(c)}>
                          <Pencil size={14} />
                        </button>
                        <button className="remove-btn" onClick={() => remove(c)} aria-label="حذف">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
