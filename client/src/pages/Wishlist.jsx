import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { api } from '../lib/api';
import { useSeo } from '../lib/seo';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice, finalPrice } from '../lib/format';
import EmptyState from '../components/EmptyState';

export default function Wishlist() {
  useSeo('علاقه‌مندی‌ها', 'محصولات ذخیره‌شده در فروشگاه رها استور');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { add } = useCart();
  const { toast } = useToast();

  const load = () => {
    api
      .get('/wishlist')
      .then((d) => setItems(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const removeItem = async (productId) => {
    try {
      await api.del(`/wishlist/${productId}`);
      setItems((list) => list.filter((w) => w.product.id !== productId));
      toast('از علاقه‌مندی‌ها حذف شد', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const moveToCart = (product) => {
    if (product.stock <= 0) return toast('این محصول ناموجود است', 'error');
    add(product, { size: product.sizes?.[0] || '', color: product.colors?.[0] || '' });
    toast('به سبد خرید اضافه شد');
  };

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="loading-block">
            <div className="spinner" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>علاقه‌مندی‌ها</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>علاقه‌مندی‌ها</span>
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="لیست علاقه‌مندی‌ها خالی است"
            description="با زدن روی قلب محصولات، آن‌ها را اینجا نگه دارید"
            action="مشاهده محصولات"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-4 mt-3">
            {items.map(({ product }) => {
              const now = finalPrice(product);
              return (
                <article key={product.id} className="product-card fade-up">
                  <Link to={`/product/${product.slug}`} className="product-card__imgwrap">
                    <img src={product.images?.[0] || ''} alt={product.name} loading="lazy" />
                  </Link>
                  <div className="product-card__body">
                    <Link to={`/product/${product.slug}`} className="product-card__name">
                      {product.name}
                    </Link>
                    <div className="product-card__price">
                      <span className="price-now">
                        {formatPrice(now)} <span className="price-currency">تومان</span>
                      </span>
                    </div>
                    <div className="flex" style={{ gap: 8, marginTop: 8 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => moveToCart(product)}
                        disabled={product.stock <= 0}
                      >
                        <ShoppingBag size={14} /> افزودن
                      </button>
                      <button
                        className="remove-btn"
                        onClick={() => removeItem(product.id)}
                        aria-label="حذف از علاقه‌مندی"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
