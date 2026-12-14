import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Eye, Heart } from 'lucide-react';
import { formatINR } from '../services/api';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function ProductCard({ product, onQuickView }) {
  const { addToCart } = useCart();
  const { showToast } = useStore();
  const { user } = useAuth();

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const defaultVariantId = product.variants?.[0]?._id || null;
      await addToCart(product._id, defaultVariantId, 1);
      showToast(`${product.name} added to cart`);
    } catch (err) {
      showToast(err.userMessage || 'Could not add item', 'danger');
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in to save items to your wishlist', 'warning');
      return;
    }
    try {
      const res = await api.post('/wishlist/toggle', { productId: product._id });
      showToast(res.data.message);
    } catch (err) {
      showToast(err.userMessage || 'Wishlist update failed', 'danger');
    }
  };

  const inStock = product.variants?.length
    ? product.variants.some((v) => v.stock > 0)
    : product.stock > 0;

  return (
    <div className="np-card h-100 d-flex flex-column overflow-hidden">
      <div className="position-relative bg-light p-3 text-center">
        <Link to={`/products/${product.slug}`} className="d-block">
          <img
            src={product.images?.[0] || '/images/products/watch-x1.jpg'}
            alt={product.name}
            loading="lazy"
            className="img-fluid rounded-3"
            style={{ height: 210, objectFit: 'contain' }}
          />
        </Link>
        {product.discountPercent > 0 && (
          <span className="position-absolute top-0 start-0 m-2 np-badge-discount">
            {product.discountPercent}% OFF
          </span>
        )}
        <div className="position-absolute top-0 end-0 m-2 d-flex flex-column gap-1">
          <button
            className="btn btn-light btn-sm rounded-circle shadow-sm p-1"
            style={{ width: 32, height: 32 }}
            onClick={handleWishlist}
            title="Save to Wishlist"
            aria-label="Save to Wishlist"
          >
            <Heart size={15} />
          </button>
          {onQuickView && (
            <button
              className="btn btn-light btn-sm rounded-circle shadow-sm p-1"
              style={{ width: 32, height: 32 }}
              onClick={() => onQuickView(product)}
              title="Quick View"
              aria-label="Quick View"
            >
              <Eye size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="p-3 d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <span className="text-uppercase text-secondary fw-semibold" style={{ fontSize: '0.72rem' }}>
            {product.brand}
          </span>
          {product.reviewCount > 0 ? (
            <span className="d-inline-flex align-items-center gap-1 small fw-semibold text-dark">
              <Star size={13} fill="#F59E0B" color="#F59E0B" />
              {product.avgRating} ({product.reviewCount})
            </span>
          ) : (
            <span className="text-muted" style={{ fontSize: '0.72rem' }}>
              New Release
            </span>
          )}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="text-decoration-none text-dark fw-semibold mb-2 lh-sm"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-2">
          <div className="d-flex align-items-baseline gap-2 mb-2">
            <span className="fw-bold fs-5 text-dark">{formatINR(product.sellingPrice)}</span>
            {product.mrp > product.sellingPrice && (
              <span className="text-muted text-decoration-line-through small">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>

          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className={`small fw-medium ${inStock ? 'text-success' : 'text-danger'}`}>
              {inStock ? 'In Stock' : 'Out of Stock'}
            </span>
            <button
              className="btn np-btn-primary btn-sm d-inline-flex align-items-center gap-1"
              onClick={handleAdd}
              disabled={!inStock}
            >
              <ShoppingCart size={14} />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
