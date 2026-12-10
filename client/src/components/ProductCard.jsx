import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { formatPrice, finalPrice, discountPercent } from '../lib/format';

/**
 * کارت محصول در لیست‌ها — با علاقه‌مندی و افزودن سریع به سبد
 */
export default function ProductCard({ product, onWishlistChange, inWishlist: initialWish }) {
  const { add } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const now = finalPrice(product);
  const off = discountPercent(product.price, product.discountPrice);
  const isNew = Date.now() - new Date(product.createdAt).getTime() < 1000 * 60 * 60 * 24 * 21;
  const out = product.stock <= 0;

  const toggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast('برای افزودن به علاقه‌مندی‌ها وارد شوید', 'info');
      navigate('/login');
      return;
    }
    try {
      const data = await api.post(`/wishlist/${product.id}`, {});
      toast(data.message, data.inWishlist ? 'success' : 'info');
      onWishlistChange?.(product.id, data.inWishlist);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const quickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (out) {
      toast('این محصول ناموجود است', 'error');
      return;
    }
    // اگر چند سایز دارد، انتخاب سایز در صفحه محصول انجام شود
    if (product.sizes?.length > 1) {
      navigate(`/product/${product.slug}`);
      toast('برای انتخاب سایز، وارد صفحه محصول شوید', 'info');
      return;
    }
    add(product, { size: product.sizes?.[0] || '', color: product.colors?.[0] || '' });
    toast('به سبد خرید اضافه شد');
  };

  return (
    <article className="product-card">
      <Link to={`/product/${product.slug}`} className="product-card__imgwrap" aria-label={product.name}>
        <div className="product-card__badges">
          {off > 0 && <span className="badge badge-discount">٪{formatPrice(off)} تخفیف</span>}
          {isNew && !out && <span className="badge badge-new">جدید</span>}
          {product.isFeatured && <span className="badge badge-feature">ویژه</span>}
          {out && <span className="badge badge-out">ناموجود</span>}
        </div>
        <img src={product.images?.[0] || ''} alt={product.name} loading="lazy" />
      </Link>

      <button
        className={`product-card__wish ${initialWish ? 'active' : ''}`}
        onClick={toggleWishlist}
        aria-label={initialWish ? 'حذف از علاقه‌مندی' : 'افزودن به علاقه‌مندی'}
        aria-pressed={!!initialWish}
      >
        <Heart size={17} fill={initialWish ? 'currentColor' : 'none'} />
      </button>

      <div className="product-card__body">
        {product.brand && <span className="product-card__brand">{product.brand}</span>}
        <Link to={`/product/${product.slug}`} className="product-card__name">
          {product.name}
        </Link>

        <div className="product-card__rating">
          <Star size={13} fill="currentColor" color="var(--gold)" />
          <span>{Number(product.avgRating || 0).toLocaleString('fa-IR', { maximumFractionDigits: 1 })}</span>
          <span className="text-dim">({formatPrice(product.reviewCount || 0)} نظر)</span>
        </div>

        <div className="product-card__price">
          <span className="price-now">
            {formatPrice(now)} <span className="price-currency">تومان</span>
          </span>
          {off > 0 && <span className="price-old">{formatPrice(product.price)}</span>}
        </div>

        <button className="btn btn-outline btn-sm product-card__add" onClick={quickAdd} disabled={out}>
          <ShoppingBag size={15} />
          {out ? 'ناموجود' : 'افزودن به سبد'}
        </button>
      </div>
    </article>
  );
}
