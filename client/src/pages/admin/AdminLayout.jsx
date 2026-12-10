import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Users,
  Ticket,
  Boxes,
  BarChart3,
  Mail,
  Store,
} from 'lucide-react';

const NAV = [
  { to: '/admin', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'محصولات', icon: Package },
  { to: '/admin/categories', label: 'دسته‌بندی‌ها', icon: Tags },
  { to: '/admin/orders', label: 'سفارش‌ها', icon: ShoppingCart },
  { to: '/admin/users', label: 'کاربران', icon: Users },
  { to: '/admin/coupons', label: 'کد تخفیف‌ها', icon: Ticket },
  { to: '/admin/inventory', label: 'موجودی انبار', icon: Boxes },
  { to: '/admin/reports', label: 'گزارش فروش', icon: BarChart3 },
  { to: '/admin/messages', label: 'پیام‌ها', icon: Mail },
];

/** چیدمان پنل مدیریت — فقط برای مدیر فروشگاه */
export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar" aria-label="منوی مدیریت">
        <div className="side-title">پنل مدیریت رها استور</div>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <n.icon size={17} /> {n.label}
          </NavLink>
        ))}
        <div className="side-title">فروشگاه</div>
        <Link to="/">
          <Store size={17} /> مشاهده فروشگاه
        </Link>
      </aside>

      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
