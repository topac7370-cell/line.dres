import { Link } from 'react-router-dom';
import { ShieldCheck, Gem, Truck, Users, Award, HeartHandshake } from 'lucide-react';
import { useSeo } from '../lib/seo';

const VALUES = [
  { icon: Gem, title: 'کیفیت تضمینی', text: 'پارچه‌های درجه‌یک و دوخت حرفه‌ای؛ کالاهایی که خودمان استفاده می‌کنیم.' },
  { icon: ShieldCheck, title: 'خرید مطمئن', text: 'پرداخت امن با درگاه زرین‌پال و حفاظت از اطلاعات شما.' },
  { icon: Truck, title: 'ارسال سریع', text: 'بسته‌بندی شیک و ارسال به سراسر ایران در کمترین زمان ممکن.' },
  { icon: Users, title: 'پشتیبانی واقعی', text: 'تیم پشتیبانی ما پاسخ‌گوی سؤالات و مشکلات شماست.' },
  { icon: Award, title: 'ضمانت بازگشت', text: 'تا ۷ روز امکان تعویض یا بازگشت کالا بدون قید و شرط.' },
  { icon: HeartHandshake, title: 'مشتری‌مداری', text: 'رضایت مشتری، معیار اصلی موفقیت ماست.' },
];

export default function About() {
  useSeo('درباره ما', 'آشنایی با فروشگاه اینترنتی رها استور، تاریخچه و ارزش‌های ما');

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>درباره رها استور</h1>
          <div className="breadcrumb">
            <Link to="/">خانه</Link>
            <span className="sep">/</span>
            <span>درباره ما</span>
          </div>
        </div>

        <div className="about-grid">
          <div className="about-text fade-up">
            <h2 style={{ fontSize: 24, marginBottom: 16 }}>
              استایل خاص، <span className="text-gold">رها از شلوغی</span>
            </h2>
            <p>
              رها استور از دل یک ایده ساده متولد شد: پوشاک باکیفیت ایرانی باید هم زیبا باشد، هم
              منصفانه قیمت‌گذاری شود و هم خریدش تجربه‌ای دلپذیر باشد. ما مجموعه‌ای از بهترین طراحی‌ها
              را برای بانوان و آقایان گرد هم آورده‌ایم.
            </p>
            <p>
              تیم ما با وسواس روی انتخاب پارچه، کنترل کیفیت دوخت و بسته‌بندی محصولات کار می‌کند تا
              تجربه‌ای در خور شما رقم بخورد. از لحظه انتخاب کالا تا تحویل بسته، کنار شما هستیم.
            </p>
            <p>
              فروشگاه اینترنتی رها استور با درگاه پرداخت امن زرین‌پال، ارسال سریع به سراسر ایران و
              ضمانت بازگشت ۷ روزه، خریدی مطمئن را برای شما رقم می‌زند.
            </p>
            <div className="flex mt-3" style={{ gap: 12 }}>
              <Link to="/shop" className="btn btn-primary">
                مشاهده محصولات
              </Link>
              <Link to="/contact" className="btn btn-outline">
                تماس با ما
              </Link>
            </div>
          </div>
          <img
            src="/images/categories/women.jpg"
            alt="مجموعه پوشاک رها استور"
            loading="lazy"
            className="fade-up"
          />
        </div>

        <section className="section" aria-labelledby="values-title">
          <div className="section__head">
            <h2 className="section__title" id="values-title">
              ارزش‌های ما
            </h2>
          </div>
          <div className="values-grid">
            {VALUES.map((v) => (
              <div key={v.title} className="value-card fade-up">
                <v.icon size={34} strokeWidth={1.6} />
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
