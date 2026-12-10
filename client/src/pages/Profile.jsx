import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  User,
  MapPin,
  KeyRound,
  Package,
  Heart,
  LogOut,
  Plus,
  Trash2,
  Save,
  Home,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { initial } from '../lib/format';

const emptyAddr = {
  label: '',
  recipient: '',
  mobile: '',
  province: '',
  city: '',
  postalCode: '',
  line: '',
  isDefault: false,
};

export default function Profile() {
  useSeo('حساب کاربری', 'مدیریت اطلاعات حساب و آدرس‌های ارسال');
  const { user, logout, isAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('info');
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [addresses, setAddresses] = useState([]);
  const [addr, setAddr] = useState(emptyAddr);
  const [editingAddr, setEditingAddr] = useState(null); // null | 'new' | id
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setProfile({ name: user.name, email: user.email || '' });
  }, [user]);

  const loadAddresses = () => {
    api
      .get('/addresses')
      .then((d) => setAddresses(d.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const d = await api.put('/users/me', profile);
      toast(d.message);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast('تکرار رمز جدید مطابقت ندارد', 'error');
    setSaving(true);
    try {
      const d = await api.post('/users/me/password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      toast(d.message);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEditAddr = (a) => {
    setAddr(a ? { ...a } : { ...emptyAddr, recipient: user?.name || '', mobile: user?.mobile || '' });
    setEditingAddr(a ? a.id : 'new');
  };

  const saveAddr = async (e) => {
    e.preventDefault();
    // اعتبارسنجی سمت کلاینت (همان قانون سمت سرور)
    if (!/^\d{10}$/.test(addr.postalCode.trim())) {
      toast('کد پستی باید ۱۰ رقم باشد', 'error');
      setSaving(false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        label: addr.label || '',
        recipient: addr.recipient,
        mobile: addr.mobile,
        province: addr.province,
        city: addr.city,
        postalCode: addr.postalCode,
        line: addr.line,
        isDefault: !!addr.isDefault,
      };
      const d =
        editingAddr && editingAddr !== 'new'
          ? await api.put(`/addresses/${editingAddr}`, payload)
          : await api.post('/addresses', payload);
      toast(d.message);
      setEditingAddr(null);
      setAddr(emptyAddr);
      loadAddresses();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteAddr = async (id) => {
    if (!confirm('این آدرس حذف شود؟')) return;
    try {
      await api.del(`/addresses/${id}`);
      toast('آدرس حذف شد', 'info');
      loadAddresses();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast('خارج شدید', 'info');
    navigate('/');
  };

  if (!user) return null;

  const tabs = [
    { id: 'info', label: 'اطلاعات حساب', icon: User },
    { id: 'addresses', label: 'آدرس‌های من', icon: MapPin },
    { id: 'password', label: 'تغییر رمز', icon: KeyRound },
  ];

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>حساب کاربری</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>حساب کاربری</span>
          </div>
        </div>

        <div className="profile-layout">
          <aside className="profile-aside">
            <div className="avatar">{initial(user.name)}</div>
            <div className="pname">{user.name}</div>
            <div className="pmobile">{user.mobile}</div>

            <nav className="profile-nav">
              {tabs.map((t) => (
                <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
                  <t.icon size={17} /> {t.label}
                </button>
              ))}
              <hr style={{ borderColor: 'var(--border)' }} />
              <Link to="/orders">
                <Package size={17} /> سفارش‌های من
              </Link>
              <Link to="/wishlist">
                <Heart size={17} /> علاقه‌مندی‌ها
              </Link>
              {isAdmin && (
                <Link to="/admin">
                  <LayoutDashboard size={17} /> پنل مدیریت
                </Link>
              )}
              <button onClick={handleLogout} style={{ color: 'var(--danger)' }}>
                <LogOut size={17} /> خروج از حساب
              </button>
            </nav>
          </aside>

          <div className="profile-main">
            {/* ── اطلاعات حساب ── */}
            {tab === 'info' && (
              <div className="fade-up">
                <h2>اطلاعات حساب کاربری</h2>
                <form onSubmit={saveProfile} className="form-grid" style={{ maxWidth: 560 }}>
                  <div className="field full">
                    <label>نام و نام خانوادگی</label>
                    <input
                      className="input"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      required
                      minLength={2}
                    />
                  </div>
                  <div className="field">
                    <label>شماره موبایل</label>
                    <input className="input" value={user.mobile} dir="ltr" disabled style={{ textAlign: 'end' }} />
                    <span className="form-hint">شماره موبایل، شناسه حساب شماست و قابل تغییر نیست</span>
                  </div>
                  <div className="field">
                    <label>ایمیل (اختیاری)</label>
                    <input
                      className="input"
                      type="email"
                      dir="ltr"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      placeholder="you@example.com"
                      style={{ textAlign: 'end' }}
                    />
                  </div>
                  <div className="full">
                    <button className="btn btn-primary" disabled={saving}>
                      <Save size={16} /> {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ── آدرس‌ها ── */}
            {tab === 'addresses' && (
              <div className="fade-up">
                <div className="flex-between" style={{ marginBottom: 20 }}>
                  <h2 style={{ margin: 0, border: 'none', padding: 0 }}>آدرس‌های ارسال</h2>
                  {editingAddr === null && (
                    <button className="btn btn-primary btn-sm" onClick={() => startEditAddr(null)}>
                      <Plus size={15} /> آدرس جدید
                    </button>
                  )}
                </div>

                {editingAddr === null && addresses.length === 0 && (
                  <div className="alert alert-info">
                    هنوز آدرسی ذخیره نکرده‌اید؛ اولین آدرس خود را اضافه کنید تا در خریدهای بعدی سریع‌تر باشید.
                  </div>
                )}

                {editingAddr === null &&
                  addresses.map((a) => (
                    <div key={a.id} className="saved-address" style={{ marginBottom: 12, cursor: 'default' }}>
                      <Home size={17} style={{ color: 'var(--gold)', marginTop: 4 }} />
                      <div style={{ flex: 1 }}>
                        <div className="addr-title">
                          {a.label || 'آدرس'} {a.isDefault && '• پیش‌فرض'}
                        </div>
                        <div className="addr-text">
                          {a.recipient} — {a.province}، {a.city}، {a.line}
                          <br />
                          کد پستی {a.postalCode} | {a.mobile}
                        </div>
                      </div>
                      <div className="flex" style={{ gap: 4 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => startEditAddr(a)}>
                          ویرایش
                        </button>
                        <button className="remove-btn" onClick={() => deleteAddr(a.id)} aria-label="حذف آدرس">
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))}

                {editingAddr !== null && (
                  <form onSubmit={saveAddr} className="form-grid fade-up">
                    <div className="field">
                      <label>نام گیرنده *</label>
                      <input
                        className="input"
                        value={addr.recipient}
                        onChange={(e) => setAddr({ ...addr, recipient: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>شماره موبایل *</label>
                      <input
                        className="input"
                        dir="ltr"
                        style={{ textAlign: 'end' }}
                        value={addr.mobile}
                        onChange={(e) => setAddr({ ...addr, mobile: e.target.value.replace(/\D/g, '').slice(0, 11) })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>استان *</label>
                      <input
                        className="input"
                        value={addr.province}
                        onChange={(e) => setAddr({ ...addr, province: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>شهر *</label>
                      <input
                        className="input"
                        value={addr.city}
                        onChange={(e) => setAddr({ ...addr, city: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>کد پستی * (۱۰ رقم)</label>
                      <input
                        className="input"
                        dir="ltr"
                        style={{ textAlign: 'end' }}
                        value={addr.postalCode}
                        onChange={(e) => setAddr({ ...addr, postalCode: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>برچسب</label>
                      <input
                        className="input"
                        value={addr.label || ''}
                        onChange={(e) => setAddr({ ...addr, label: e.target.value })}
                        placeholder="خانه، کار..."
                      />
                    </div>
                    <div className="field full">
                      <label>نشانی کامل *</label>
                      <textarea
                        className="textarea"
                        style={{ minHeight: 70 }}
                        value={addr.line}
                        onChange={(e) => setAddr({ ...addr, line: e.target.value })}
                        required
                      />
                    </div>
                    <div className="full flex-between">
                      <label className="checkbox">
                        <input
                          type="checkbox"
                          checked={!!addr.isDefault}
                          onChange={(e) => setAddr({ ...addr, isDefault: e.target.checked })}
                        />
                        آدرس پیش‌فرض
                      </label>
                      <div className="flex">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingAddr(null)}>
                          انصراف
                        </button>
                        <button className="btn btn-primary btn-sm" disabled={saving}>
                          <Save size={15} /> ذخیره آدرس
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ── تغییر رمز ── */}
            {tab === 'password' && (
              <div className="fade-up">
                <h2>تغییر رمز عبور</h2>
                <form onSubmit={changePassword} className="form-grid" style={{ maxWidth: 560 }}>
                  <div className="field full">
                    <label>رمز عبور فعلی *</label>
                    <input
                      className="input"
                      type="password"
                      value={pw.currentPassword}
                      onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                      required
                      autoComplete="current-password"
                    />
                  </div>
                  <div className="field">
                    <label>رمز جدید *</label>
                    <input
                      className="input"
                      type="password"
                      value={pw.newPassword}
                      onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                      required
                      minLength={8}
                      autoComplete="new-password"
                    />
                    <span className="form-hint">حداقل ۸ کاراکتر، شامل حرف و رقم</span>
                  </div>
                  <div className="field">
                    <label>تکرار رمز جدید *</label>
                    <input
                      className="input"
                      type="password"
                      value={pw.confirm}
                      onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                      required
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="full">
                    <button className="btn btn-primary" disabled={saving}>
                      <KeyRound size={16} /> تغییر رمز عبور
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
