import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Eye, EyeOff, UserPlus, Loader2, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSeo } from '../lib/seo';

export default function Register() {
  useSeo('ثبت‌نام', 'ساخت حساب کاربری رایگان در فروشگاه رها استور');
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', mobile: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const rules = [
    { ok: form.password.length >= 8, text: 'حداقل ۸ کاراکتر' },
    { ok: /[A-Za-z]/.test(form.password), text: 'حداقل یک حرف انگلیسی' },
    { ok: /\d/.test(form.password), text: 'حداقل یک رقم' },
    { ok: form.confirm.length > 0 && form.confirm === form.password, text: 'تطابق با تکرار رمز' },
  ];
  const allOk = rules.every((r) => r.ok);

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) return setError('نام خود را وارد کنید');
    if (!/^09\d{9}$/.test(form.mobile.trim())) return setError('شماره موبایل معتبر نیست');
    if (!allOk) return setError('شرایط رمز عبور برقرار نیست');

    setLoading(true);
    try {
      await register(form.name.trim(), form.mobile.trim(), form.password);
      toast('ثبت‌نام با موفقیت انجام شد؛ خوش آمدید');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="logo">
          RAHA<span>STORE</span>
        </div>
        <h1>ساخت حساب کاربری</h1>
        <p className="sub">ثبت‌نام با شماره موبایل — فقط چند ثانیه</p>

        <form onSubmit={submit} noValidate>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="name">نام و نام خانوادگی</label>
            <input
              id="name"
              className="input"
              placeholder="مثال: سارا محمدی"
              value={form.name}
              onChange={set('name')}
              autoComplete="name"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="rmobile">شماره موبایل</label>
            <input
              id="rmobile"
              className="input"
              dir="ltr"
              style={{ textAlign: 'end' }}
              inputMode="numeric"
              placeholder="09121234567"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 11) })}
              autoComplete="tel"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="rpass">رمز عبور</label>
            <div className="password-wrap">
              <input
                id="rpass"
                className="input"
                type={showPass ? 'text' : 'password'}
                placeholder="رمز عبور"
                value={form.password}
                onChange={set('password')}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="toggle"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'پنهان کردن رمز' : 'نمایش رمز'}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="flex flex-wrap mt-1" style={{ gap: 8 }}>
              {rules.slice(0, 3).map((r) => (
                <span
                  key={r.text}
                  style={{
                    fontSize: 11.5,
                    color: r.ok ? 'var(--success)' : 'var(--text-3)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {r.ok ? <Check size={12} /> : <X size={12} />} {r.text}
                </span>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="rconfirm">تکرار رمز عبور</label>
            <input
              id="rconfirm"
              className="input"
              type={showPass ? 'text' : 'password'}
              placeholder="تکرار رمز عبور"
              value={form.confirm}
              onChange={set('confirm')}
              autoComplete="new-password"
              required
            />
          </div>

          <button className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> در حال ثبت‌نام...
              </>
            ) : (
              <>
                <UserPlus size={17} /> ثبت‌نام
              </>
            )}
          </button>
        </form>

        <p className="alt">
          قبلاً ثبت‌نام کرده‌اید؟ <Link to="/login">ورود به حساب</Link>
        </p>
      </div>
    </div>
  );
}
