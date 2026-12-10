import { Link } from 'react-router-dom';
import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { useToast } from '../context/ToastContext.jsx';

const empty = { name: '', mobile: '', email: '', subject: '', message: '' };

export default function Contact() {
  useSeo('تماس با ما', 'ارتباط با تیم پشتیبانی فروشگاه رها استور');
  const { toast } = useToast();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'نام را وارد کنید';
    if (!/^09\d{9}$/.test(form.mobile.trim())) errs.mobile = 'شماره موبایل معتبر نیست';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'ایمیل معتبر نیست';
    if (form.message.trim().length < 10) errs.message = 'متن پیام حداقل ۱۰ حرف باشد';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSending(true);
    try {
      const d = await api.post('/contact', form);
      toast(d.message);
      setForm(empty);
      setSent(true);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>تماس با ما</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>تماس با ما</span>
          </div>
        </div>

        <div className="contact-layout">
          <div className="contact-info-card fade-up">
            <h2 style={{ fontSize: 19, marginBottom: 8 }}>راه‌های ارتباطی</h2>
            <p style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 2.1, marginBottom: 12 }}>
              سؤال، انتقاد یا پیشنهادی دارید؟ از طریق روش‌های زیر با ما در تماس باشید؛ در اسرع وقت
              پاسخ می‌دهیم.
            </p>

            <div className="contact-line">
              <div className="ic">
                <MapPin size={19} />
              </div>
              <div>
                <div className="t">آدرس دفتر</div>
                <div className="v">تهران، خیابان آزادی، پلاک ۱۲، طبقه ۳</div>
              </div>
            </div>
            <div className="contact-line">
              <div className="ic">
                <Phone size={19} />
              </div>
              <div>
                <div className="t">تلفن پشتیبانی</div>
                <div className="v" style={{ direction: 'ltr', textAlign: 'end' }}>
                  ۰۲۱-۱۲۳۴۵۶۷۸
                </div>
              </div>
            </div>
            <div className="contact-line">
              <div className="ic">
                <Mail size={19} />
              </div>
              <div>
                <div className="t">ایمیل</div>
                <div className="v">info@rahastore.ir</div>
              </div>
            </div>
            <div className="contact-line">
              <div className="ic">
                <Clock size={19} />
              </div>
              <div>
                <div className="t">ساعت پاسخ‌گویی</div>
                <div className="v">شنبه تا پنجشنبه، ۹ صبح تا ۶ عصر</div>
              </div>
            </div>
          </div>

          <div className="card card-pad fade-up">
            <h2 style={{ fontSize: 19, marginBottom: 18 }}>فرم ارسال پیام</h2>
            {sent && (
              <div className="alert alert-success mb-3">
                پیام شما با موفقیت ثبت شد؛ به‌زودی با شما تماس می‌گیریم.
              </div>
            )}
            <form onSubmit={submit} className="form-grid" noValidate>
              <div className="field">
                <label>
                  نام و نام خانوادگی <span className="req">*</span>
                </label>
                <input className="input" value={form.name} onChange={set('name')} required />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>
              <div className="field">
                <label>
                  شماره موبایل <span className="req">*</span>
                </label>
                <input
                  className="input"
                  dir="ltr"
                  style={{ textAlign: 'end' }}
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 11) })}
                  required
                />
                {errors.mobile && <span className="field-error">{errors.mobile}</span>}
              </div>
              <div className="field full">
                <label>ایمیل (اختیاری)</label>
                <input
                  className="input"
                  type="email"
                  dir="ltr"
                  style={{ textAlign: 'end' }}
                  value={form.email}
                  onChange={set('email')}
                  placeholder="you@example.com"
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>
              <div className="field full">
                <label>موضوع</label>
                <input
                  className="input"
                  value={form.subject}
                  onChange={set('subject')}
                  placeholder="مثال: سؤال درباره سایز"
                  maxLength={120}
                />
              </div>
              <div className="field full">
                <label>
                  متن پیام <span className="req">*</span>
                </label>
                <textarea
                  className="textarea"
                  value={form.message}
                  onChange={set('message')}
                  placeholder="پیام خود را بنویسید..."
                  maxLength={2000}
                  required
                />
                {errors.message && <span className="field-error">{errors.message}</span>}
              </div>
              <div className="full">
                <button className="btn btn-primary" disabled={sending}>
                  {sending ? (
                    <>
                      <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> در حال ارسال...
                    </>
                  ) : (
                    <>
                      <Send size={16} /> ارسال پیام
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
