import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Truck,
  ShieldCheck,
  RefreshCw,
  ShoppingCart,
  Zap,
  Tag,
  CheckCircle2,
  MapPin,
  CreditCard,
  ZoomIn,
} from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import SEO from '../components/SEO';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast, recordRecentlyViewed } = useStore();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviewsData, setReviewsData] = useState({
    reviews: [],
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    customerImages: [],
  });
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [zoomed, setZoomed] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [pincode, setPincode] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState(null);
  const [pinError, setPinError] = useState('');

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [reviewFiles, setReviewFiles] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);

  useEffect(() => {
    document.body.classList.add('has-sticky-bar');
    return () => document.body.classList.remove('has-sticky-bar');
  }, []);

  useEffect(() => {
    setLoading(true);
    setDeliveryInfo(null);
    setZoomed(false);
    setQuantity(1);

    api
      .get(`/products/${slug}`)
      .then((res) => {
        const { product: prod, relatedProducts } = res.data.data;
        setProduct(prod);
        setRelated(relatedProducts || []);
        setSelectedVariant(prod.variants?.[0] || null);
        setActiveImage(prod.variants?.[0]?.image || prod.images?.[0] || '/images/products/watch-x1.jpg');
        recordRecentlyViewed(prod);

        try {
          const rec = JSON.parse(localStorage.getItem('nexapulse_recent') || '[]').filter(
            (r) => r._id !== prod._id
          );
          setRecentProducts(rec.slice(0, 4));
        } catch {
          setRecentProducts([]);
        }

        return Promise.all([api.get(`/reviews/${prod._id}`), api.get('/coupons')]);
      })
      .then(([revRes, coupRes]) => {
        setReviewsData(revRes.data.data);
        setCoupons(coupRes.data.data.coupons || []);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-5 text-center">
        <h2 className="fw-bold">Product Not Found</h2>
        <Link to="/products" className="btn np-btn-primary mt-3">
          Back to Store
        </Link>
      </div>
    );
  }

  const activePrice = selectedVariant ? selectedVariant.sellingPrice : product.sellingPrice;
  const activeMrp = selectedVariant ? selectedVariant.mrp : product.mrp;
  const activeDiscount =
    activeMrp > activePrice ? Math.round(((activeMrp - activePrice) / activeMrp) * 100) : 0;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;

  const galleryImages = Array.from(
    new Set([
      ...(selectedVariant?.image ? [selectedVariant.image] : []),
      ...(product.images || []),
    ])
  );

  const handleAddToCart = async () => {
    try {
      await addToCart(product._id, selectedVariant?._id || null, quantity);
      showToast(`${product.name} added to cart`);
    } catch (err) {
      showToast(err.userMessage || 'Unable to add to cart', 'danger');
    }
  };

  const handleBuyNow = async () => {
    try {
      await addToCart(product._id, selectedVariant?._id || null, quantity);
      navigate('/checkout');
    } catch (err) {
      showToast(err.userMessage || 'Unable to proceed', 'danger');
    }
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    setPinError('');
    try {
      const res = await api.get(`/delivery-check/${pincode}`);
      setDeliveryInfo(res.data.data);
    } catch (err) {
      setDeliveryInfo(null);
      setPinError(err.userMessage || 'Invalid PIN code');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in to submit a review', 'warning');
      return;
    }
    try {
      const formData = new FormData();
      formData.append('productId', product._id);
      formData.append('rating', reviewForm.rating);
      formData.append('title', reviewForm.title);
      formData.append('comment', reviewForm.comment);
      for (const f of reviewFiles) formData.append('images', f);

      const res = await api.post('/reviews', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(res.data.message);
      setReviewForm({ rating: 5, title: '', comment: '' });
      setReviewFiles([]);
    } catch (err) {
      showToast(err.userMessage || 'Could not submit review', 'danger');
    }
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    brand: { '@type': 'Brand', name: product.brand },
    description: product.shortDescription,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: activePrice,
      availability:
        activeStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <SEO
        title={product.seo?.title || `${product.name} | YashPromoter`}
        description={product.seo?.description || product.shortDescription}
        ogImage={activeImage}
        structuredData={structuredData}
      />

      <div className="container py-4">
        {/* Breadcrumb */}
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb small">
            <li className="breadcrumb-item">
              <Link to="/">Home</Link>
            </li>
            <li className="breadcrumb-item">
              <Link to="/products">Products</Link>
            </li>
            {product.category && (
              <li className="breadcrumb-item">
                <Link to={`/products?category=${product.category.slug}`}>
                  {product.category.name}
                </Link>
              </li>
            )}
            <li className="breadcrumb-item active" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Main Hero Split */}
        <div className="row g-5">
          {/* Gallery */}
          <div className="col-lg-6">
            <div
              className={`np-gallery-main p-4 text-center mb-3 ${zoomed ? 'zoomed' : ''}`}
              onClick={() => setZoomed(!zoomed)}
              title="Click to toggle zoom"
            >
              <img
                src={activeImage}
                alt={product.name}
                className="img-fluid"
                style={{ maxHeight: 430, objectFit: 'contain' }}
              />
              <span className="position-absolute bottom-0 end-0 m-3 badge bg-white text-dark border shadow-sm">
                <ZoomIn size={13} className="me-1" /> {zoomed ? 'Click to reset' : 'Click to zoom'}
              </span>
            </div>

            <div className="d-flex flex-wrap gap-2">
              {galleryImages.map((img, i) => (
                <button
                  key={i}
                  className={`np-thumb-btn ${activeImage === img ? 'active' : ''}`}
                  onClick={() => setActiveImage(img)}
                >
                  <img src={img} alt={`${product.name} view ${i + 1}`} className="img-fluid" />
                </button>
              ))}
            </div>
          </div>

          {/* Purchase Panel */}
          <div className="col-lg-6">
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="text-uppercase text-primary fw-bold small">{product.brand}</span>
              {product.modelNumber && (
                <span className="badge bg-light text-secondary border">Model: {product.modelNumber}</span>
              )}
            </div>

            <h1 className="h2 fw-bold mb-2">{product.name}</h1>

            {/* Rating & Review Count */}
            <div className="d-flex align-items-center gap-3 mb-3">
              {product.reviewCount > 0 ? (
                <a href="#reviews" className="text-decoration-none d-inline-flex align-items-center gap-1 text-dark fw-semibold">
                  <Star size={16} fill="#F59E0B" color="#F59E0B" />
                  <span>{product.avgRating}</span>
                  <span className="text-secondary fw-normal">({product.reviewCount} Verified Reviews)</span>
                </a>
              ) : (
                <span className="text-secondary small">No reviews yet — be the first to review</span>
              )}
              <span className={`badge ${activeStock > 0 ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                {activeStock > 0 ? `In Stock (${activeStock} units)` : 'Out of Stock'}
              </span>
            </div>

            {/* Pricing */}
            <div className="p-3 rounded-4 bg-light border mb-4">
              <div className="d-flex align-items-baseline gap-3">
                <span className="display-6 fw-bold text-dark">{formatINR(activePrice)}</span>
                {activeMrp > activePrice && (
                  <>
                    <span className="fs-5 text-muted text-decoration-line-through">
                      {formatINR(activeMrp)}
                    </span>
                    <span className="np-badge-discount">{activeDiscount}% OFF</span>
                  </>
                )}
              </div>
              <div className="small text-secondary mt-1">Inclusive of all taxes (GST)</div>
            </div>

            {/* Variants */}
            {product.variants?.length > 0 && (
              <div className="mb-4">
                <div className="fw-semibold small mb-2">
                  Select Finish: <span className="text-primary">{selectedVariant?.colorName}</span>
                  {selectedVariant?.size && ` (${selectedVariant.size})`}
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v._id}
                      className={`np-swatch-btn ${selectedVariant?._id === v._id ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedVariant(v);
                        if (v.image) setActiveImage(v.image);
                      }}
                    >
                      <span className="np-swatch-dot" style={{ backgroundColor: v.colorHex }} />
                      <span>{v.colorName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="row g-3 align-items-center mb-4">
              <div className="col-auto">
                <div className="input-group" style={{ width: 130 }}>
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    −
                  </button>
                  <input
                    type="text"
                    readOnly
                    className="form-control text-center fw-semibold"
                    value={quantity}
                    aria-label="Quantity"
                  />
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setQuantity(Math.min(activeStock || 1, quantity + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="col d-flex gap-2">
                <button
                  className="btn btn-outline-dark flex-grow-1 py-2 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                  onClick={handleAddToCart}
                  disabled={activeStock <= 0}
                >
                  <ShoppingCart size={18} />
                  <span>Add to Cart</span>
                </button>
                <button
                  className="btn np-btn-primary flex-grow-1 py-2 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                  onClick={handleBuyNow}
                  disabled={activeStock <= 0}
                >
                  <Zap size={18} />
                  <span>Buy Now</span>
                </button>
              </div>
            </div>

            {/* Active Coupons */}
            {coupons.length > 0 && (
              <div className="mb-4">
                <div className="fw-semibold small mb-2 d-flex align-items-center gap-1">
                  <Tag size={15} className="text-primary" /> Available Coupon Offers
                </div>
                <div className="d-flex flex-column gap-2">
                  {coupons.slice(0, 2).map((c) => (
                    <div key={c._id} className="p-2 px-3 rounded-3 border bg-light small d-flex justify-content-between">
                      <span>
                        Use <strong className="text-primary">{c.code}</strong> — {c.description}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PIN Code Delivery Checker */}
            <div className="np-card p-3 mb-4">
              <div className="fw-semibold small mb-2 d-flex align-items-center gap-2">
                <MapPin size={16} className="text-primary" /> Check Delivery & COD Availability
              </div>
              <form onSubmit={handleCheckPincode} className="d-flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  className="form-control form-control-sm"
                  placeholder="Enter 6-digit PIN code (e.g. 800001)"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
                <button className="btn btn-dark btn-sm px-3" type="submit">
                  Check
                </button>
              </form>
              {pinError && <div className="text-danger small mt-2">{pinError}</div>}
              {deliveryInfo && (
                <div className="text-success small mt-2 d-flex align-items-center gap-2">
                  <Truck size={15} />
                  <span>
                    Estimated delivery by{' '}
                    <strong>
                      {new Date(deliveryInfo.estimatedDeliveryDate).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </strong>{' '}
                    • COD Available
                  </span>
                </div>
              )}
            </div>

            {/* Trust, Payment & Warranty */}
            <div className="row g-2 small text-secondary">
              <div className="col-6 d-flex align-items-center gap-2">
                <ShieldCheck size={16} className="text-primary flex-shrink-0" />
                <span>{product.warranty}</span>
              </div>
              <div className="col-6 d-flex align-items-center gap-2">
                <RefreshCw size={16} className="text-primary flex-shrink-0" />
                <span>{product.replacementPolicy}</span>
              </div>
              <div className="col-12 d-flex align-items-center gap-2 mt-2">
                <CreditCard size={16} className="text-primary flex-shrink-0" />
                <span>Razorpay UPI, Cards, Netbanking & Cash on Delivery accepted</span>
              </div>
            </div>
          </div>
        </div>

        {/* Highlights & Features */}
        {(product.highlights?.length > 0 || product.features?.length > 0) && (
          <section className="py-5 mt-4 border-top">
            <h3 className="fw-bold mb-4">Key Highlights & Engineering</h3>
            {product.features?.length > 0 && (
              <div className="row g-3 mb-4">
                {product.features.map((f, idx) => (
                  <div className="col-md-3" key={idx}>
                    <div className="np-card p-3 h-100 bg-light">
                      <h6 className="fw-bold text-primary mb-1">{f.title}</h6>
                      <p className="small text-secondary mb-0">{f.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="row g-2">
              {product.highlights.map((h, i) => (
                <div className="col-md-6" key={i}>
                  <div className="d-flex align-items-center gap-2 p-2">
                    <CheckCircle2 size={17} className="text-success flex-shrink-0" />
                    <span className="fw-medium">{h}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Description & Technical Specifications */}
        <section className="py-4 border-top">
          <div className="row g-5">
            <div className="col-lg-6">
              <h3 className="fw-bold mb-3">Product Overview</h3>
              <p className="text-secondary lh-lg">{product.longDescription}</p>

              {product.videos?.length > 0 && (
                <div className="mt-4">
                  <h5 className="fw-bold mb-2">Product Video</h5>
                  <video src={product.videos[0]} controls className="w-100 rounded-4 border" />
                </div>
              )}
            </div>

            <div className="col-lg-6">
              <h3 className="fw-bold mb-3">Technical Specifications</h3>
              <div className="table-responsive np-card">
                <table className="table table-striped mb-0 small">
                  <tbody>
                    {product.specifications?.map((spec, idx) => (
                      <tr key={idx}>
                        <th className="text-secondary fw-semibold" style={{ width: '40%' }}>
                          {spec.key}
                        </th>
                        <td className="text-dark fw-medium">{spec.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Product Comparison */}
        {related.length > 0 && (
          <section className="py-5 border-top">
            <h3 className="fw-bold mb-3">Compare with Similar Models</h3>
            <div className="table-responsive np-card">
              <table className="table align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>Model</th>
                    <th>Price</th>
                    <th>Discount</th>
                    <th>Warranty</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {[product, ...related.slice(0, 2)].map((item) => (
                    <tr key={item._id}>
                      <td className="fw-semibold">
                        <Link to={`/products/${item.slug}`} className="text-decoration-none">
                          {item.name}
                        </Link>
                      </td>
                      <td className="fw-bold">{formatINR(item.sellingPrice)}</td>
                      <td>{item.discountPercent}% OFF</td>
                      <td>{item.warranty}</td>
                      <td>{item.stock > 0 ? 'In Stock' : 'Out of Stock'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Customer Reviews & Image Gallery */}
        <section id="reviews" className="py-5 border-top">
          <h3 className="fw-bold mb-4">Customer Reviews</h3>
          <div className="row g-5">
            <div className="col-lg-5">
              <div className="np-card p-4 mb-4">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="display-4 fw-bold text-dark">
                    {product.reviewCount > 0 ? product.avgRating : '—'}
                  </div>
                  <div>
                    <div className="fw-semibold">
                      {product.reviewCount > 0
                        ? `Based on ${product.reviewCount} verified reviews`
                        : 'No approved reviews yet'}
                    </div>
                    <div className="small text-secondary">100% genuine database records</div>
                  </div>
                </div>
                {[5, 4, 3, 2, 1].map((star) => (
                  <div key={star} className="d-flex align-items-center gap-2 small mb-1">
                    <span style={{ width: 28 }}>{star} ★</span>
                    <div className="progress flex-grow-1" style={{ height: 7 }}>
                      <div
                        className="progress-bar bg-warning"
                        style={{
                          width: `${
                            product.reviewCount > 0
                              ? ((reviewsData.breakdown[star] || 0) / product.reviewCount) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <span className="text-secondary" style={{ width: 24 }}>
                      {reviewsData.breakdown[star] || 0}
                    </span>
                  </div>
                ))}
              </div>

              <div className="np-card p-4">
                <h5 className="fw-bold mb-3">Write a Review</h5>
                <form onSubmit={handleSubmitReview}>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Rating</label>
                    <select
                      className="form-select form-select-sm"
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    >
                      <option value={5}>5 Stars — Excellent</option>
                      <option value={4}>4 Stars — Very Good</option>
                      <option value={3}>3 Stars — Average</option>
                      <option value={2}>2 Stars — Below Average</option>
                      <option value={1}>1 Star — Poor</option>
                    </select>
                  </div>
                  <div className="mb-2">
                    <input
                      type="text"
                      required
                      className="form-control form-control-sm"
                      placeholder="Review headline"
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    />
                  </div>
                  <div className="mb-2">
                    <textarea
                      required
                      rows={3}
                      className="form-control form-control-sm"
                      placeholder="Share your honest experience..."
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-secondary">Upload Photos (optional)</label>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="form-control form-control-sm"
                      onChange={(e) => setReviewFiles(Array.from(e.target.files))}
                    />
                  </div>
                  <button className="btn np-btn-primary btn-sm w-100" type="submit">
                    Submit Review
                  </button>
                </form>
              </div>
            </div>

            <div className="col-lg-7">
              {reviewsData.customerImages?.length > 0 && (
                <div className="mb-4">
                  <h6 className="fw-semibold mb-2">Customer Photos</h6>
                  <div className="d-flex flex-wrap gap-2">
                    {reviewsData.customerImages.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt="Customer upload"
                        className="rounded-3 border"
                        style={{ width: 80, height: 80, objectFit: 'cover' }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {reviewsData.reviews.length === 0 ? (
                <div className="np-card p-4 text-center text-secondary">
                  No customer reviews have been published for this product yet.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {reviewsData.reviews.map((rev) => (
                    <div key={rev._id} className="np-card p-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-bold">{rev.user?.name || 'Customer'}</span>
                        {rev.isVerifiedPurchase && (
                          <span className="badge bg-success-subtle text-success">Verified Purchase</span>
                        )}
                      </div>
                      <div className="text-warning small mb-1">{'★'.repeat(rev.rating)}</div>
                      <h6 className="fw-semibold mb-1">{rev.title}</h6>
                      <p className="small text-secondary mb-2">{rev.comment}</p>
                      {rev.images?.length > 0 && (
                        <div className="d-flex gap-2">
                          {rev.images.map((img, i) => (
                            <img
                              key={i}
                              src={img}
                              alt="Review"
                              className="rounded-2 border"
                              style={{ width: 64, height: 64, objectFit: 'cover' }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Product FAQs */}
        {product.faqs?.length > 0 && (
          <section className="py-4 border-top">
            <h3 className="fw-bold mb-3">Product FAQs</h3>
            <div className="row g-3">
              {product.faqs.map((faq, i) => (
                <div className="col-md-6" key={i}>
                  <div className="np-card p-3 h-100">
                    <h6 className="fw-bold mb-1">{faq.question}</h6>
                    <p className="small text-secondary mb-0">{faq.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related & Recently Viewed */}
        {related.length > 0 && (
          <section className="py-4 border-top">
            <h3 className="fw-bold mb-3">Related Products</h3>
            <div className="row g-4">
              {related.map((p) => (
                <div className="col-sm-6 col-lg-3" key={p._id}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}

        {recentProducts.length > 0 && (
          <section className="py-4 border-top">
            <h3 className="fw-bold mb-3">Recently Viewed</h3>
            <div className="row g-4">
              {recentProducts.map((p) => (
                <div className="col-sm-6 col-lg-3" key={p._id}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Mobile Purchase Bar */}
      <div className="np-sticky-mobile-bar d-md-none">
        <div className="d-flex align-items-center justify-content-between gap-3">
          <div>
            <div className="fw-bold fs-5 lh-1">{formatINR(activePrice)}</div>
            <div className="small text-secondary text-truncate" style={{ maxWidth: 160 }}>
              {product.name}
            </div>
          </div>
          <button
            className="btn np-btn-primary px-4"
            onClick={handleBuyNow}
            disabled={activeStock <= 0}
          >
            {activeStock > 0 ? 'Buy Now' : 'Out of Stock'}
          </button>
        </div>
      </div>
    </>
  );
}
