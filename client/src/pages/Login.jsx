import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSeo } from '../lib/seo';

export default function Login() {
  useSeo('ورود به حساب', 'ورود امن به حساب کاربری رها استور');
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^09\d{9}$/.test(mobile.trim())) {
      setError('شماره موبایل معتبر نیست (مثال: 09121234567)');
      return;
    }
    if (!password) {
      setError('رمز عبور را وارد کنید');
      return;
    }
    setLoading(true);
    try {
      await login(mobile.trim(), password);
      toast('خوش آمدید');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="logo">
          RAHA<span>STORE</span>
        </div>
        <h1>ورود به حساب کاربری</h1>
        <p className="sub">برای ادامه خرید و پیگیری سفارش‌ها وارد شوید</p>

        <form onSubmit={submit} noValidate>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="mobile">شماره موبایل</label>
            <input
              id="mobile"
              className="input"
              dir="ltr"
              style={{ textAlign: 'end' }}
              inputMode="numeric"
              autoComplete="tel"
              placeholder="09121234567"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 11))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">رمز عبور</label>
            <div className="password-wrap">
              <input
                id="password"
                className="input"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="رمز عبور"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
          </div>

          <button className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> در حال ورود...
              </>
            ) : (
              <>
                <LogIn size={17} /> ورود
              </>
            )}
          </button>
        </form>

        <p className="alt">
          حساب کاربری ندارید؟ <Link to="/register">ثبت‌نام رایگان</Link>
        </p>

        <div className="alert alert-info mt-3" style={{ fontSize: 12.5 }}>
          <div>
            <strong>حساب نمونه:</strong>
            <br />
            کاربر: ۰۹۱۲۱۱۱۱۱۱۱ / User@1234
            <br />
            مدیر: ۰۹۱۲۰۰۰۰۰۰۰ / Admin@123456
          </div>
        </div>
      </div>
    </div>
  );
}
