import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Upload } from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminProducts() {
  const { showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [catName, setCatName] = useState('');

  const emptyForm = {
    name: '',
    slug: '',
    sku: '',
    brand: 'YashPromoter',
    category: '',
    shortDescription: '',
    longDescription: '',
    mrp: '',
    sellingPrice: '',
    stock: 20,
    images: '/images/products/watch-x1.jpg',
    videos: '',
    warranty: '1 Year YashPromoter India Warranty',
    isPublished: true,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
  };
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    const [pRes, cRes] = await Promise.all([api.get('/admin/products'), api.get('/categories')]);
    setProducts(pRes.data.data.products);
    setCategories(cRes.data.data.categories);
    if (!form.category && cRes.data.data.categories[0]) {
      setForm((f) => ({ ...f, category: cRes.data.data.categories[0]._id }));
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleUploadImages = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const res = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const existing = form.images ? form.images.split(',').map((s) => s.trim()).filter(Boolean) : [];
      setForm({ ...form, images: [...existing, ...res.data.data.urls].join(', ') });
      showToast('Uploaded to Cloudinary');
    } catch (err) {
      showToast(err.userMessage || 'Upload failed', 'danger');
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        mrp: Number(form.mrp),
        sellingPrice: Number(form.sellingPrice),
        stock: Number(form.stock),
        images: form.images.split(',').map((s) => s.trim()).filter(Boolean),
        videos: form.videos ? form.videos.split(',').map((s) => s.trim()).filter(Boolean) : [],
      };
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        showToast('Product updated');
      } else {
        await api.post('/admin/products', payload);
        showToast('Product created');
      }
      setEditingId(null);
      setForm(emptyForm);
      loadData();
    } catch (err) {
      showToast(err.userMessage || 'Failed to save product', 'danger');
    }
  };

  const handleEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      brand: p.brand,
      category: p.category?._id || '',
      shortDescription: p.shortDescription,
      longDescription: p.longDescription,
      mrp: p.mrp,
      sellingPrice: p.sellingPrice,
      stock: p.stock,
      images: (p.images || []).join(', '),
      videos: (p.videos || []).join(', '),
      warranty: p.warranty,
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await api.delete(`/admin/products/${id}`);
    showToast('Product deleted');
    loadData();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await api.post('/admin/categories', { name: catName.trim(), slug });
    setCatName('');
    showToast('Category created');
    loadData();
  };

  return (
    <div>
      <h2 className="fw-bold mb-4">Product & Category Management</h2>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <form onSubmit={handleSaveProduct} className="np-card p-4">
            <h5 className="fw-bold mb-3">{editingId ? 'Edit Product' : 'Add New Product'}</h5>
            <div className="row g-3">
              <div className="col-md-6">
                <input
                  required
                  className="form-control form-control-sm"
                  placeholder="Product Name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                      slug: editingId
                        ? form.slug
                        : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    })
                  }
                />
              </div>
              <div className="col-md-3">
                <input
                  required
                  className="form-control form-control-sm"
                  placeholder="Slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <input
                  required
                  className="form-control form-control-sm"
                  placeholder="SKU"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select form-select-sm"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <input
                  required
                  type="number"
                  className="form-control form-control-sm"
                  placeholder="MRP (₹)"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <input
                  required
                  type="number"
                  className="form-control form-control-sm"
                  placeholder="Selling Price (₹)"
                  value={form.sellingPrice}
                  onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <input
                  required
                  type="number"
                  className="form-control form-control-sm"
                  placeholder="Stock"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
              <div className="col-12">
                <input
                  required
                  className="form-control form-control-sm"
                  placeholder="Short Description"
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                />
              </div>
              <div className="col-12">
                <textarea
                  required
                  rows={2}
                  className="form-control form-control-sm"
                  placeholder="Detailed Description"
                  value={form.longDescription}
                  onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                />
              </div>
              <div className="col-md-8">
                <input
                  className="form-control form-control-sm"
                  placeholder="Image URLs (comma separated)"
                  value={form.images}
                  onChange={(e) => setForm({ ...form, images: e.target.value })}
                />
              </div>
              <div className="col-md-4">
                <label className="btn btn-outline-dark btn-sm w-100 d-flex align-items-center justify-content-center gap-1">
                  <Upload size={14} /> Upload to Cloudinary
                  <input type="file" multiple hidden onChange={handleUploadImages} />
                </label>
              </div>
              <div className="col-12 d-flex flex-wrap gap-3 small">
                <label className="form-check-label">
                  <input
                    type="checkbox"
                    className="form-check-input me-1"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Published
                </label>
                <label className="form-check-label">
                  <input
                    type="checkbox"
                    className="form-check-input me-1"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="form-check-label">
                  <input
                    type="checkbox"
                    className="form-check-input me-1"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                  />
                  Best Seller
                </label>
              </div>
            </div>
            <div className="mt-3 d-flex gap-2">
              <button className="btn np-btn-primary btn-sm d-inline-flex align-items-center gap-1">
                <Plus size={15} /> {editingId ? 'Update Product' : 'Create Product'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-light btn-sm"
                  onClick={() => {
                    setEditingId(null);
                    setForm(emptyForm);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="col-lg-4">
          <div className="np-card p-4 h-100">
            <h5 className="fw-bold mb-3">Categories</h5>
            <form onSubmit={handleCreateCategory} className="input-group input-group-sm mb-3">
              <input
                className="form-control"
                placeholder="New category name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
              <button className="btn btn-dark">Add</button>
            </form>
            <ul className="list-group list-group-flush small">
              {categories.map((c) => (
                <li key={c._id} className="list-group-item d-flex justify-content-between px-0">
                  <span>{c.name}</span>
                  <span className="text-secondary">{c.slug}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="np-card p-4">
        <h5 className="fw-bold mb-3">All Products ({products.length})</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Price / MRP</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id}>
                  <td className="fw-semibold">{p.name}</td>
                  <td>{p.sku}</td>
                  <td>
                    {formatINR(p.sellingPrice)}{' '}
                    <span className="text-muted text-decoration-line-through">{formatINR(p.mrp)}</span>
                  </td>
                  <td>{p.stock}</td>
                  <td>
                    <span className={`badge ${p.isPublished ? 'bg-success' : 'bg-secondary'}`}>
                      {p.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button className="btn btn-light btn-sm" onClick={() => handleEdit(p)}>
                        <Edit3 size={14} />
                      </button>
                      <button className="btn btn-light btn-sm text-danger" onClick={() => handleDelete(p._id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
