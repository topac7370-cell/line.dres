import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useSeo } from '../lib/seo';

export default function NotFound() {
  useSeo('صفحه یافت نشد');
  return (
    <div className="notfound">
      <div className="fade-up">
        <div className="code">۴۰۴</div>
        <h1>صفحه مورد نظر پیدا نشد</h1>
        <p>ممکن است آدرس اشتباه باشد یا صفحه حذف شده باشد.</p>
        <div className="flex" style={{ justifyContent: 'center', gap: 12 }}>
          <Link to="/" className="btn btn-primary">
            <Compass size={17} /> بازگشت به خانه
          </Link>
          <Link to="/shop" className="btn btn-outline">
            مشاهده فروشگاه
          </Link>
        </div>
      </div>
    </div>
  );
}
