import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import SEO from '../components/SEO';

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [quickProduct, setQuickProduct] = useState(null);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    params.set('page', page);
    params.set('limit', 12);

    api
      .get(`/products?${params.toString()}`)
      .then((res) => {
        setProducts(res.data.data.products);
        setPagination(res.data.data.pagination);
      })
      .finally(() => setLoading(false));
  }, [search, category, sort, minPrice, maxPrice, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <>
      <SEO title="Shop All Products | YashPromoter" />
      <div className="container py-5">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
          <div>
            <h1 className="h2 fw-bold mb-1">
              {category
                ? categories.find((c) => c.slug === category)?.name || 'Products'
                : search
                ? `Search results for "${search}"`
                : 'All Electronics & Wearables'}
            </h1>
            <p className="text-secondary small mb-0">{pagination.total} products available</p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <label className="small text-secondary text-nowrap">Sort by:</label>
            <select
              className="form-select form-select-sm"
              style={{ width: 190 }}
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
            >
              <option value="newest">Newest Arrivals</option>
              <option value="popular">Best Selling</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="discount">Highest Discount</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        <div className="row g-4">
          {/* Sidebar Filters */}
          <div className="col-lg-3">
            <div className="np-card p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-bold d-inline-flex align-items-center gap-2">
                  <SlidersHorizontal size={16} /> Filters
                </span>
                <button
                  className="btn btn-link btn-sm p-0 text-decoration-none"
                  onClick={() => setSearchParams({})}
                >
                  Clear All
                </button>
              </div>

              <div className="mb-4">
                <h6 className="fw-semibold small text-uppercase text-secondary mb-2">Category</h6>
                <div className="d-flex flex-column gap-1">
                  <button
                    className={`btn btn-sm text-start ${!category ? 'btn-primary' : 'btn-light'}`}
                    onClick={() => updateFilter('category', '')}
                  >
                    All Categories
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c._id}
                      className={`btn btn-sm text-start ${
                        category === c.slug ? 'btn-primary' : 'btn-light'
                      }`}
                      onClick={() => updateFilter('category', c.slug)}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h6 className="fw-semibold small text-uppercase text-secondary mb-2">Price Range (₹)</h6>
                <div className="row g-2">
                  <div className="col-6">
                    <input
                      type="number"
                      className="form-control form-control-sm"
                      placeholder="Min"
                      value={minPrice}
                      onChange={(e) => updateFilter('minPrice', e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <input
                      type="number"
                      className="form-control form-control-sm"
                      placeholder="Max"
                      value={maxPrice}
                      onChange={(e) => updateFilter('maxPrice', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Product Grid */}
          <div className="col-lg-9">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" />
              </div>
            ) : products.length === 0 ? (
              <div className="np-card p-5 text-center">
                <h5 className="fw-bold mb-2">No matching products found</h5>
                <p className="text-secondary small mb-3">Try adjusting your search or filter criteria.</p>
                <button className="btn np-btn-primary" onClick={() => setSearchParams({})}>
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="row g-4">
                  {products.map((p) => (
                    <div className="col-sm-6 col-md-4" key={p._id}>
                      <ProductCard product={p} onQuickView={setQuickProduct} />
                    </div>
                  ))}
                </div>

                {pagination.pages > 1 && (
                  <nav className="mt-4 d-flex justify-content-center">
                    <ul className="pagination">
                      {Array.from({ length: pagination.pages }, (_, idx) => idx + 1).map((pNum) => (
                        <li key={pNum} className={`page-item ${pNum === page ? 'active' : ''}`}>
                          <button
                            className="page-link"
                            onClick={() => updateFilter('page', String(pNum))}
                          >
                            {pNum}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </>
  );
}
