import { useEffect } from 'react';

/**
 * به‌روزرسانی عنوان و توضیحات صفحه (SEO)
 * استفاده: useSeo('عنوان صفحه', 'توضیحات')
 */
export function useSeo(title, description) {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title ? `${title} | رها استور` : 'رها استور | فروشگاه اینترنتی پوشاک';

    let meta = document.querySelector('meta[name="description"]');
    const prevDesc = meta?.content;
    if (meta && description) {
      meta.setAttribute('content', description);
    }

    return () => {
      document.title = prevTitle;
      if (meta && prevDesc) meta.setAttribute('content', prevDesc);
    };
  }, [title, description]);
}
