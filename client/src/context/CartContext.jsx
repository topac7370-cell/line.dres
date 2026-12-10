import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const CartContext = createContext(null);

const CART_KEY = 'raha_cart_v1';
const COUPON_KEY = 'raha_coupon_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** کلید یکتای هر ردیف سبد (محصول + سایز + رنگ) */
const itemKey = (it) => `${it.productId}::${it.size || ''}::${it.color || ''}`;

/**
 * سبد خرید — در localStorage نگهداری می‌شود.
 * قیمت نهایی همیشه در سرور محاسبه و اعتبارسنجی می‌شود.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => loadJson(CART_KEY, []));
  const [coupon, setCoupon] = useState(() => loadJson(COUPON_KEY, null));

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
    else localStorage.removeItem(COUPON_KEY);
  }, [coupon]);

  const add = useCallback((product, { size = '', color = '', quantity = 1 } = {}) => {
    let added = false;
    setItems((list) => {
      const key = itemKey({ productId: product.id, size, color });
      const existing = list.find((it) => itemKey(it) === key);
      if (existing) {
        added = true;
        return list.map((it) =>
          itemKey(it) === key
            ? { ...it, quantity: Math.min(it.quantity + quantity, 10, it.stock) }
            : it
        );
      }
      added = true;
      return [
        ...list,
        {
          key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.images?.[0] || '',
          price: product.price,
          discountPrice: product.discountPrice ?? null,
          brand: product.brand || '',
          stock: product.stock ?? 99,
          size,
          color,
          quantity: Math.min(quantity, 10),
        },
      ];
    });
    return added;
  }, []);

  const setQuantity = useCallback((key, quantity) => {
    setItems((list) =>
      list
        .map((it) =>
          it.key === key ? { ...it, quantity: Math.max(1, Math.min(quantity, 10, it.stock)) } : it
        )
        .filter((it) => it.quantity > 0)
    );
  }, []);

  const remove = useCallback((key) => {
    setItems((list) => list.filter((it) => it.key !== key));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const { count, subtotal, savings } = useMemo(() => {
    let c = 0;
    let s = 0;
    let save = 0;
    for (const it of items) {
      c += it.quantity;
      const unit = it.discountPrice ?? it.price;
      s += unit * it.quantity;
      save += (it.price - unit) * it.quantity;
    }
    return { count: c, subtotal: s, savings: save };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      coupon,
      setCoupon,
      add,
      setQuantity,
      remove,
      clear,
      count,
      subtotal,
      savings,
      has: (productId) => items.some((it) => it.productId === productId),
    }),
    [items, coupon, add, setQuantity, remove, clear, count, subtotal, savings]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
