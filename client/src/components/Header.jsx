import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Package,
  Phone,
  Info,
  Home as HomeIcon,
  Shirt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { formatPrice, finalPrice } from '../lib/format';

const NAV_LINKS = [
  { to: '/', label: 'خانه', icon: HomeIcon },
  { to: '/category/women', label: 'زنانه', icon: Shirt },
  { to: '/category/men', label: 'مردانه', icon: Shirt },
  { to: '/about', label: 'درباره ما', icon: Info },
  { to: '/contact', label: 'تماس با ما', icon: Phone },
];

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchWrapRef = useRef(null);
  const debounceRef = useRef(null);

  // ── جستجوی زنده با debounce ──
  const doSearch = useCallback(async (q) => {
    if (q.trim().length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const data = await api.get('/products', { search: q.trim(), limit: 5 });
      setResults(data.items || []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const onSearchChange = (value) => {
    setQuery(value);
    setShowResults(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(value), 300);
  };

  // بستن کشو با کلیک بیرون
  useEffect(() => {
    const handler = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setShowResults(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    toast('با موفقیت خارج شدید', 'info');
    navigate('/');
  };

  const navItems = (
    <>
      {NAV_LINKS.map((l) => (
        <NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setMenuOpen(false)}>
          {l.label}
        </NavLink>
      ))}
      {isAdmin && (
        <NavLink to="/admin" onClick={() => setMenuOpen(false)}>
          پنل مدیریت
        </NavLink>
      )}
    </>
  );

  return (
    <>
      <div className="topbar">
        ارسال رایگان برای سفارش‌های بالای <strong>۲٬۵۰۰٬۰۰۰ تومان</strong> • پرداخت امن با زرین‌پال
      </div>

      <header className="header">
        <div className="container header__inner">
          <button
            className="icon-btn hamburger"
            onClick={() => setMenuOpen(true)}
            aria-label="باز کردن منو"
          >
            <Menu size={22} />
          </button>

          <Link to="/" className="logo" aria-label="رها استور — صفحه اصلی">
            RAHA<span>STORE</span>
          </Link>

          <nav className="nav" aria-label="منوی اصلی">
            {NAV_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          {/* جستجوی زنده */}
          <div className="header__search" ref={searchWrapRef}>
            <form onSubmit={submitSearch} role="search">
              <Search size={17} className="search-icon" aria-hidden />
              <input
                className="input"
                type="search"
                placeholder="جستجوی محصول، برند..."
                value={query}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={() => setShowResults(true)}
                aria-label="جستجوی محصولات"
              />
            </form>
            {showResults && query.trim().length >= 2 && (
              <div className="search-results">
                {searching && <div className="search-results__empty">در حال جستجو...</div>}
                {!searching && results.length === 0 && (
                  <div className="search-results__empty">محصولی با این عبارت پیدا نشد</div>
                )}
                {!searching &&
                  results.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      className="search-results__item"
                      onClick={() => setShowResults(false)}
                    >
                      <img src={p.images?.[0] || ''} alt={p.name} loading="lazy" />
                      <div className="meta">
                        <div className="name">{p.name}</div>
                        <div className="price">{formatPrice(finalPrice(p))} تومان</div>
                      </div>
                    </Link>
                  ))}
                {!searching && results.length > 0 && (
                  <button
                    className="search-results__all"
                    onClick={() => {
                      setShowResults(false);
                      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                    }}
                  >
                    مشاهده همه نتایج
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="header__actions">
            <Link to="/wishlist" className="icon-btn" aria-label="علاقه‌مندی‌ها">
              <Heart size={21} />
            </Link>
            <Link to="/cart" className="icon-btn" aria-label={`سبد خرید (${count})`}>
              <ShoppingBag size={21} />
              {count > 0 && <span className="count">{count > 99 ? '99+' : count}</span>}
            </Link>

            {user ? (
              <div className="flex" style={{ gap: 6 }}>
                <Link to="/profile" className="user-chip">
                  <User size={16} />
                  <span className="uname">{user.name}</span>
                </Link>
                <button className="icon-btn" onClick={handleLogout} aria-label="خروج">
                  <LogOut size={19} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                <User size={16} />
                ورود | ثبت‌نام
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* منوی موبایل */}
      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`}>
        <div className="mobile-menu__backdrop" onClick={() => setMenuOpen(false)} />
        <div className="mobile-menu__panel" role="dialog" aria-label="منو">
          <button className="icon-btn mobile-menu__close" onClick={() => setMenuOpen(false)} aria-label="بستن">
            <X size={22} />
          </button>
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <HomeIcon size={18} /> خانه
          </Link>
          <Link to="/category/women" onClick={() => setMenuOpen(false)}>
            <Shirt size={18} /> پوشاک زنانه
          </Link>
          <Link to="/category/men" onClick={() => setMenuOpen(false)}>
            <Shirt size={18} /> پوشاک مردانه
          </Link>
          <Link to="/search" onClick={() => setMenuOpen(false)}>
            <Search size={18} /> جستجوی محصولات
          </Link>
          <Link to="/orders" onClick={() => setMenuOpen(false)}>
            <Package size={18} /> سفارش‌های من
          </Link>
          <Link to="/wishlist" onClick={() => setMenuOpen(false)}>
            <Heart size={18} /> علاقه‌مندی‌ها
          </Link>
          <Link to="/about" onClick={() => setMenuOpen(false)}>
            <Info size={18} /> درباره ما
          </Link>
          <Link to="/contact" onClick={() => setMenuOpen(false)}>
            <Phone size={18} /> تماس با ما
          </Link>
          {isAdmin && (
            <Link to="/admin" onClick={() => setMenuOpen(false)}>
              <LayoutDashboard size={18} /> پنل مدیریت
            </Link>
          )}
          <hr style={{ borderColor: 'var(--border)', margin: '10px 0' }} />
          {user ? (
            <button onClick={handleLogout}>
              <LogOut size={18} /> خروج از حساب ({user.name})
            </button>
          ) : (
            <Link to="/login" onClick={() => setMenuOpen(false)}>
              <User size={18} /> ورود | ثبت‌نام
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
