import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingCart, ArrowRight } from 'lucide-react';
import { formatINR } from '../services/api';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

export default function QuickViewModal({ product, onClose }) {
  const { addToCart } = useCart();
  const { showToast } = useStore();
  const [selectedVariant, setSelectedVariant] = useState(null);

  useEffect(() => {
    setSelectedVariant(product?.variants?.[0] || null);
  }, [product]);

  if (!product) return null;

  const activePrice = selectedVariant ? selectedVariant.sellingPrice : product.sellingPrice;
  const activeMrp = selectedVariant ? selectedVariant.mrp : product.mrp;
  const activeImage = selectedVariant?.image || product.images?.[0] || '/images/products/watch-x1.jpg';
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;

  const handleAdd = async () => {
    try {
      await addToCart(product._id, selectedVariant?._id || null, 1);
      showToast(`${product.name} added to cart`);
      onClose();
    } catch (err) {
      showToast(err.userMessage || 'Unable to add item', 'danger');
    }
  };

  return (
    <div
      className="modal d-block"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
      tabIndex="-1"
      onClick={onClose}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
          <div className="modal-body p-4">
            <button
              className="btn btn-light btn-sm rounded-circle position-absolute top-0 end-0 m-3"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <div className="row g-4 align-items-center">
              <div className="col-md-5 text-center bg-light rounded-4 p-3">
                <img src={activeImage} alt={product.name} className="img-fluid" style={{ maxHeight: 260 }} />
              </div>
              <div className="col-md-7">
                <span className="text-uppercase text-primary fw-semibold small">{product.brand}</span>
                <h4 className="fw-bold mt-1 mb-2">{product.name}</h4>
                <p className="text-secondary small mb-3">{product.shortDescription}</p>

                <div className="d-flex align-items-baseline gap-2 mb-3">
                  <span className="fs-4 fw-bold text-dark">{formatINR(activePrice)}</span>
                  {activeMrp > activePrice && (
                    <span className="text-muted text-decoration-line-through">{formatINR(activeMrp)}</span>
                  )}
                </div>

                {product.variants?.length > 0 && (
                  <div className="mb-3">
                    <div className="small fw-semibold mb-2">
                      Color: <span className="text-secondary">{selectedVariant?.colorName}</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      {product.variants.map((v) => (
                        <button
                          key={v._id}
                          className={`np-swatch-btn ${selectedVariant?._id === v._id ? 'active' : ''}`}
                          onClick={() => setSelectedVariant(v)}
                        >
                          <span className="np-swatch-dot" style={{ backgroundColor: v.colorHex }} />
                          <span>{v.colorName}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="d-flex flex-wrap gap-2 mt-4">
                  <button
                    className="btn np-btn-primary d-inline-flex align-items-center gap-2"
                    onClick={handleAdd}
                    disabled={activeStock <= 0}
                  >
                    <ShoppingCart size={16} />
                    <span>{activeStock > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
                  </button>
                  <Link
                    to={`/products/${product.slug}`}
                    className="btn btn-outline-dark d-inline-flex align-items-center gap-1"
                    onClick={onClose}
                  >
                    <span>Full Details</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
