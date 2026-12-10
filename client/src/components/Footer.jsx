import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Camera, Send } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Link to="/" className="logo" style={{ marginBottom: 14 }}>
              RAHA<span>STORE</span>
            </Link>
            <p>
              فروشگاه اینترنتی رها استور؛ عرضه پوشاک زنانه و مردانه با کیفیت عالی، طراحی مدرن و قیمت
              مناسب. خرید مطمئن، پرداخت امن و ارسال سریع به سراسر ایران.
            </p>
            <div className="footer__social">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="اینستاگرام">
                <Camera size={18} />
              </a>
              <a href="https://t.me" target="_blank" rel="noreferrer" aria-label="تلگرام">
                <Send size={18} />
              </a>
              <Link to="/contact" aria-label="تماس با ما">
                <Mail size={18} />
              </Link>
            </div>
          </div>

          <div>
            <h4>دسترسی سریع</h4>
            <ul>
              <li>
                <Link to="/">صفحه اصلی</Link>
              </li>
              <li>
                <Link to="/category/women">پوشاک زنانه</Link>
              </li>
              <li>
                <Link to="/category/men">پوشاک مردانه</Link>
              </li>
              <li>
                <Link to="/search">جستجوی محصولات</Link>
              </li>
              <li>
                <Link to="/orders">پیگیری سفارش</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>خدمات مشتریان</h4>
            <ul>
              <li>
                <Link to="/about">درباره ما</Link>
              </li>
              <li>
                <Link to="/contact">تماس با ما</Link>
              </li>
              <li>
                <Link to="/profile">حساب کاربری</Link>
              </li>
              <li>
                <Link to="/wishlist">علاقه‌مندی‌ها</Link>
              </li>
              <li>
                <Link to="/cart">سبد خرید</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>ارتباط با ما</h4>
            <ul className="footer__contact">
              <li>
                <MapPin size={16} />
                تهران، خیابان آزادی، پلاک ۱۲
              </li>
              <li>
                <Phone size={16} />
                <span style={{ direction: 'ltr' }}>۰۲۱-۱۲۳۴۵۶۷۸</span>
              </li>
              <li>
                <Mail size={16} />
                info@rahastore.ir
              </li>
              <li>
                <Clock size={16} />
                شنبه تا پنجشنبه، ۹ تا ۱۸
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          © {year} <strong>رها استور</strong> — تمام حقوق محفوظ است | پرداخت امن با زرین‌پال
        </div>
      </div>
    </footer>
  );
}
