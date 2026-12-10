import { useParams, useNavigate, Link } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { Save, Upload, X, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';

const empty = {
  name: '',
  description: '',
  brand: '',
  price: '',
  discountPrice: '',
  images: [],
  sizes: [],
  colors: [],
  stock: '0',
  isFeatured: false,
  isActive: true,
  categoryId: '',
};

/** ورودی برچسب‌ها (سایز/رنگ) با امکان افزودن و حذف */
function TagInput({ values, onChange, placeholder }) {
  const [input, setInput] = useState('');
  const add = () => {
    const v = input.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setInput('');
  };
  return (
    <div className="tag-input">
      {values.map((v) => (
        <span key={v} className="tag">
          {v}
          <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`حذف ${v}`}>
            ×
          </button>
        </span>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
        placeholder={placeholder}
      />
    </div>
  );
}

export default function AdminProductForm() {
  const { id } = useParams();
  const isEdit = !!id;
  useSeo(isEdit ? 'ویرایش محصول' : 'افزودن محصول');
  const navigate = useNavigate();
  const { toast } = useToast();

  const [form, setForm] = useState(empty);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api
      .get('/admin/categories')
      .then((d) => {
        setCategories(d.items || []);
        if (!isEdit && d.items?.length && !form.categoryId) {
          setForm((f) => ({ ...f, categoryId: d.items[0].id }));
        }
      })
      .catch((e) => toast(e.message, 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/admin/products/${id}`)
      .then((d) => {
        const p = d.product;
        setForm({
          name: p.name,
          description: p.description || '',
          brand: p.brand || '',
          price: String(p.price),
          discountPrice: p.discountPrice != null ? String(p.discountPrice) : '',
          images: p.images || [],
          sizes: p.sizes || [],
          colors: p.colors || [],
          stock: String(p.stock),
          isFeatured: !!p.isFeatured,
          isActive: !!p.isActive,
          categoryId: p.categoryId,
        });
      })
      .catch((e) => {
        toast(e.message, 'error');
        navigate('/admin/products');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
  };

  const uploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast('حجم تصویر باید کمتر از ۵ مگابایت باشد', 'error');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'آپلود ناموفق');
      setForm((f) => ({ ...f, images: [...f.images, data.url] }));
      toast('تصویر آپلود شد');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.name.trim().length < 3) return toast('نام محصول را وارد کنید', 'error');
    if (!form.categoryId) return toast('دسته‌بندی را انتخاب کنید', 'error');
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) return toast('قیمت معتبر نیست', 'error');
    const discountPrice = form.discountPrice === '' ? null : Number(form.discountPrice);
    if (discountPrice != null && discountPrice >= price) return toast('قیمت تخفیف باید کمتر از قیمت اصلی باشد', 'error');

    setSaving(true);
    try {
      const payload = {
        ...form,
        price,
        discountPrice,
        stock: Number(form.stock) || 0,
        images: form.images,
      };
      const d = isEdit
        ? await api.put(`/admin/products/${id}`, payload)
        : await api.post('/admin/products', payload);
      toast(d.message);
      navigate('/admin/products');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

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
        <h1>{isEdit ? 'ویرایش محصول' : 'افزودن محصول جدید'}</h1>
        <Link to="/admin/products" className="btn btn-ghost">
          <ArrowRight size={16} /> بازگشت به لیست
        </Link>
      </div>

      <form className="product-form" onSubmit={submit}>
        {/* ── ستون اصلی ── */}
        <div className="panel">
          <div className="field mb-3">
            <label>
              نام محصول <span className="req">*</span>
            </label>
            <input className="input" value={form.name} onChange={set('name')} maxLength={120} required />
          </div>

          <div className="grid grid-2 mb-3" style={{ gap: 16 }}>
            <div className="field">
              <label>
                برند
              </label>
              <input className="input" value={form.brand} onChange={set('brand')} placeholder="مثال: روشا" maxLength={60} />
            </div>
            <div className="field">
              <label>
                دسته‌بندی <span className="req">*</span>
              </label>
              <select className="select" value={form.categoryId} onChange={set('categoryId')} required>
                <option value="">— انتخاب کنید —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field mb-3">
            <label>توضیحات محصول</label>
            <textarea
              className="textarea"
              style={{ minHeight: 160 }}
              value={form.description}
              onChange={set('description')}
              maxLength={4000}
              placeholder="جنس پارچه، ویژگی‌ها، راهنمای شست‌وشو..."
            />
          </div>

          <div className="grid grid-3 mb-3" style={{ gap: 16 }}>
            <div className="field">
              <label>
                قیمت اصلی (تومان) <span className="req">*</span>
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.price}
                onChange={set('price')}
                required
              />
            </div>
            <div className="field">
              <label>قیمت تخفیف (تومان)</label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.discountPrice}
                onChange={set('discountPrice')}
                placeholder="خالی = بدون تخفیف"
              />
            </div>
            <div className="field">
              <label>
                موجودی انبار <span className="req">*</span>
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.stock}
                onChange={set('stock')}
                required
              />
            </div>
          </div>

          <div className="grid grid-2" style={{ gap: 16 }}>
            <div className="field">
              <label>سایزها (Enter برای افزودن)</label>
              <TagInput values={form.sizes} onChange={(v) => setForm({ ...form, sizes: v })} placeholder="S, M, L..." />
            </div>
            <div className="field">
              <label>رنگ‌ها (Enter برای افزودن)</label>
              <TagInput values={form.colors} onChange={(v) => setForm({ ...form, colors: v })} placeholder="مشکی، سفید..." />
            </div>
          </div>
        </div>

        {/* ── ستون کناری: تصاویر و تنظیمات ── */}
        <div>
          <div className="panel mb-3">
            <h3>تصاویر محصول</h3>
            <div className="image-preview-row">
              {form.images.map((img, i) => (
                <div key={img + i} className="pv">
                  <img src={img} alt="" />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, images: form.images.filter((_, x) => x !== i) })}
                    aria-label="حذف تصویر"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={uploadImage} hidden id="img-upload" />
            <label htmlFor="img-upload" className="btn btn-outline btn-block mt-2" style={{ cursor: 'pointer' }}>
              {uploading ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> در حال آپلود...
                </>
              ) : (
                <>
                  <Upload size={16} /> آپلود تصویر
                </>
              )}
            </label>
            <p className="form-hint mt-2">
              یا URL تصویر را اضافه کنید:
            </p>
            <div className="flex mt-1" style={{ gap: 8 }}>
              <input
                className="input"
                placeholder="/images/products/..."
                id="img-url"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const v = e.currentTarget.value.trim();
                    if (v) {
                      setForm((f) => ({ ...f, images: [...f.images, v] }));
                      e.currentTarget.value = '';
                    }
                  }
                }}
              />
            </div>
          </div>

          <div className="panel mb-3">
            <h3>تنظیمات نمایش</h3>
            <div className="flex" style={{ flexDirection: 'column', gap: 12, alignItems: 'stretch' }}>
              <label className="checkbox">
                <input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} />
                نمایش در محصولات ویژه صفحه اصلی
              </label>
              <label className="checkbox">
                <input type="checkbox" checked={form.isActive} onChange={set('isActive')} />
                فعال (نمایش در فروشگاه)
              </label>
            </div>
          </div>

          <button className="btn btn-primary btn-lg btn-block" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> در حال ذخیره...
              </>
            ) : (
              <>
                <Save size={17} /> {isEdit ? 'ذخیره تغییرات' : 'ایجاد محصول'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
