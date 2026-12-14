import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Cpu,
  RefreshCw,
  Tag,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import SEO from '../components/SEO';

export default function HomePage() {
  const { categories, banners, showToast } = useStore();
  const [featured, setFeatured] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [quickProduct, setQuickProduct] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/products?featured=true&limit=4'),
      api.get('/products?bestSeller=true&limit=4'),
      api.get('/products?newArrival=true&limit=4'),
      api.get('/coupons'),
    ])
      .then(([fRes, bRes, nRes, cRes]) => {
        setFeatured(fRes.data.data.products);
        setBestSellers(bRes.data.data.products);
        setNewArrivals(nRes.data.data.products);
        setCoupons(cRes.data.data.coupons);
      })
      .catch(() => {});
  }, []);

  const heroBanner = banners.find((b) => b.placement === 'HERO') || {
    badgeText: 'FLAGSHIP RELEASE',
    title: 'Chrono X1 AI Smartwatch',
    subtitle:
      '1000-nit AMOLED brilliance, Dual-Band GPS, and on-wrist AI assistant. Engineered for everyday precision.',
    ctaText: 'Explore Chrono X1',
    ctaLink: '/products/nexapulse-chrono-x1-ai-smartwatch',
    image: '/images/products/watch-x1.jpg',
  };

  const promoBanner = banners.find((b) => b.placement === 'PROMO');

  const handleNewsletter = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/store/newsletter', { email: newsletterEmail });
      showToast(res.data.message);
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.userMessage || 'Subscription failed', 'danger');
    }
  };

  return (
    <>
      <SEO />

      {/* Hero Section */}
      <section className="py-5" style={{ background: 'linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)' }}>
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              {heroBanner.badgeText && (
                <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold px-3 py-2 rounded-pill mb-3">
                  {heroBanner.badgeText}
                </span>
              )}
              <h1 className="display-5 fw-bold text-dark mb-3 lh-sm">{heroBanner.title}</h1>
              <p className="lead text-secondary mb-4">{heroBanner.subtitle}</p>
              <div className="d-flex flex-wrap gap-3">
                <Link
                  to={heroBanner.ctaLink}
                  className="btn np-btn-primary btn-lg d-inline-flex align-items-center gap-2"
                >
                  <span>{heroBanner.ctaText}</span>
                  <ArrowRight size={18} />
                </Link>
                <Link to="/products" className="btn btn-outline-dark btn-lg rounded-3">
                  Browse Store
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-4 mt-4 pt-2 small text-secondary fw-medium">
                <span className="d-inline-flex align-items-center gap-1">
                  <ShieldCheck size={16} className="text-primary" /> 1-Year Official Warranty
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <Truck size={16} className="text-primary" /> Free Shipping ₹999+
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <RefreshCw size={16} className="text-primary" /> 7-Day Replacement
                </span>
              </div>
            </div>
            <div className="col-lg-6 text-center">
              <div className="bg-white rounded-4 p-4 shadow-sm border d-inline-block">
                <img
                  src={heroBanner.image}
                  alt={heroBanner.title}
                  className="img-fluid"
                  style={{ maxHeight: 380 }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-5">
        <div className="container">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <h2 className="fw-bold mb-1">Shop by Category</h2>
              <p className="text-secondary mb-0">Curated electronics & smart accessories</p>
            </div>
            <Link to="/products" className="text-primary fw-semibold text-decoration-none">
              View All →
            </Link>
          </div>
          <div className="row g-3">
            {categories.map((cat) => (
              <div className="col-6 col-md-4 col-lg" key={cat._id}>
                <Link
                  to={`/products?category=${cat.slug}`}
                  className="np-card p-3 text-center d-block text-decoration-none h-100"
                >
                  <img
                    src={cat.image || '/images/products/watch-x1.jpg'}
                    alt={cat.name}
                    className="img-fluid mb-2"
                    style={{ height: 90, objectFit: 'contain' }}
                  />
                  <h6 className="fw-semibold text-dark mb-1">{cat.name}</h6>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      {featured.length > 0 && (
        <section className="py-5 bg-light">
          <div className="container">
            <div className="d-flex justify-content-between align-items-end mb-4">
              <div>
                <h2 className="fw-bold mb-1">Featured Hardware</h2>
                <p className="text-secondary mb-0">Flagship wearables, ANC audio & GaN power</p>
              </div>
              <Link to="/products?featured=true" className="text-primary fw-semibold text-decoration-none">
                See All →
              </Link>
            </div>
            <div className="row g-4">
              {featured.map((p) => (
                <div className="col-sm-6 col-lg-3" key={p._id}>
                  <ProductCard product={p} onQuickView={setQuickProduct} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Active Offers & Coupons */}
      {coupons.length > 0 && (
        <section className="py-5">
          <div className="container">
            <div className="rounded-4 p-4 p-lg-5 bg-dark text-white">
              <div className="row align-items-center g-4">
                <div className="col-lg-5">
                  <span className="badge bg-primary mb-2">ACTIVE STORE OFFERS</span>
                  <h3 className="fw-bold mb-2">Transparent Savings at Checkout</h3>
                  <p className="text-secondary mb-0">
                    Apply any verified store coupon below in your cart or checkout page.
                  </p>
                </div>
                <div className="col-lg-7">
                  <div className="row g-3">
                    {coupons.slice(0, 3).map((c) => (
                      <div className="col-md-4" key={c._id}>
                        <div className="border border-secondary border-opacity-50 rounded-3 p-3 h-100 bg-white bg-opacity-10">
                          <div className="d-flex align-items-center gap-2 text-info fw-bold mb-1">
                            <Tag size={15} />
                            <span>{c.code}</span>
                          </div>
                          <p className="small text-light opacity-75 mb-0">{c.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="py-5">
          <div className="container">
            <div className="d-flex justify-content-between align-items-end mb-4">
              <div>
                <h2 className="fw-bold mb-1">Best Sellers</h2>
                <p className="text-secondary mb-0">Most popular picks across India</p>
              </div>
              <Link to="/products?sort=popular" className="text-primary fw-semibold text-decoration-none">
                Shop Popular →
              </Link>
            </div>
            <div className="row g-4">
              {bestSellers.map((p) => (
                <div className="col-sm-6 col-lg-3" key={p._id}>
                  <ProductCard product={p} onQuickView={setQuickProduct} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Promo Banner */}
      {promoBanner && (
        <section className="py-4">
          <div className="container">
            <div className="np-card p-4 p-lg-5 bg-light">
              <div className="row align-items-center g-4">
                <div className="col-md-8">
                  <span className="badge bg-primary bg-opacity-10 text-primary mb-2">
                    {promoBanner.badgeText || 'FEATURED'}
                  </span>
                  <h3 className="fw-bold mb-2">{promoBanner.title}</h3>
                  <p className="text-secondary mb-3">{promoBanner.subtitle}</p>
                  <Link to={promoBanner.ctaLink} className="btn np-btn-dark">
                    {promoBanner.ctaText}
                  </Link>
                </div>
                <div className="col-md-4 text-center">
                  <img src={promoBanner.image} alt={promoBanner.title} style={{ maxHeight: 190 }} />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="py-5 bg-light">
          <div className="container">
            <div className="d-flex justify-content-between align-items-end mb-4">
              <div>
                <h2 className="fw-bold mb-1">New Arrivals</h2>
                <p className="text-secondary mb-0">Latest hardware additions to our lineup</p>
              </div>
              <Link to="/products?sort=newest" className="text-primary fw-semibold text-decoration-none">
                Explore New →
              </Link>
            </div>
            <div className="row g-4">
              {newArrivals.map((p) => (
                <div className="col-sm-6 col-lg-3" key={p._id}>
                  <ProductCard product={p} onQuickView={setQuickProduct} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="py-5">
        <div className="container">
          <h2 className="fw-bold text-center mb-4">Why Choose YashPromoter</h2>
          <div className="row g-4">
            {[
              {
                icon: <Cpu size={24} className="text-primary" />,
                title: 'Verified Hardware Specs',
                desc: 'Every display brightness, battery rating, and sensor claim matches factory specifications.',
              },
              {
                icon: <ShieldCheck size={24} className="text-primary" />,
                title: 'Secure Razorpay & COD',
                desc: 'Server-verified UPI, cards, and netbanking via Razorpay, plus Cash on Delivery.',
              },
              {
                icon: <Truck size={24} className="text-primary" />,
                title: 'Real-Time Order Tracking',
                desc: 'Track every milestone from confirmation to dispatch and doorstep delivery.',
              },
              {
                icon: <CheckCircle2 size={24} className="text-primary" />,
                title: '1-Year India Warranty',
                desc: 'Hassle-free 7-day replacement and 1-year official manufacturer warranty.',
              },
            ].map((item, idx) => (
              <div className="col-md-6 col-lg-3" key={idx}>
                <div className="np-card p-4 h-100">
                  <div className="mb-3">{item.icon}</div>
                  <h5 className="fw-bold mb-2">{item.title}</h5>
                  <p className="text-secondary small mb-0">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + Newsletter */}
      <section className="py-5 bg-light">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-7">
              <h3 className="fw-bold mb-4">Frequently Asked Questions</h3>
              <div className="accordion" id="homeFaq">
                {[
                  {
                    q: 'How long does shipping take across India?',
                    a: 'Metro cities typically receive orders in 2–3 business days; other serviceable PIN codes take 4–5 business days. Shipping is free above ₹999.',
                  },
                  {
                    q: 'What payment methods are accepted?',
                    a: 'We accept UPI, Credit/Debit Cards, Netbanking, and Wallets via Razorpay, as well as Cash on Delivery (COD).',
                  },
                  {
                    q: 'Are customer reviews verified?',
                    a: 'Yes. Every review is moderated, and buyers with a delivered order for that product receive a Verified Purchase badge.',
                  },
                ].map((faq, i) => (
                  <div className="accordion-item border rounded-3 mb-2 overflow-hidden" key={i}>
                    <h2 className="accordion-header">
                      <button
                        className={`accordion-button ${i !== 0 ? 'collapsed' : ''} fw-semibold`}
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target={`#faq-${i}`}
                      >
                        {faq.q}
                      </button>
                    </h2>
                    <div
                      id={`faq-${i}`}
                      className={`accordion-collapse collapse ${i === 0 ? 'show' : ''}`}
                      data-bs-parent="#homeFaq"
                    >
                      <div className="accordion-body text-secondary small">{faq.a}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5">
              <div className="np-card p-4 p-lg-5 h-100 d-flex flex-column justify-content-center">
                <Mail size={28} className="text-primary mb-3" />
                <h4 className="fw-bold mb-2">Stay Updated on New Drops</h4>
                <p className="text-secondary small mb-4">
                  Get notified about firmware updates, new smartwatch releases, and exclusive member coupon codes.
                </p>
                <form onSubmit={handleNewsletter} className="d-flex gap-2">
                  <input
                    type="email"
                    required
                    className="form-control"
                    placeholder="Enter your email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                  />
                  <button className="btn np-btn-primary flex-shrink-0" type="submit">
                    Subscribe
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </>
  );
}
