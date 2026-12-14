import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import api, { formatINR } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setData(res.data.data))
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  const { metrics, recentOrders, bestSellers, monthlySales } = data;

  const chartData = {
    labels: monthlySales.length ? monthlySales.map((m) => m._id) : ['Current'],
    datasets: [
      {
        label: 'Monthly Revenue (₹)',
        data: monthlySales.length ? monthlySales.map((m) => m.revenue) : [metrics.totalSales],
        backgroundColor: '#2563EB',
        borderRadius: 6,
      },
    ],
  };

  const kpis = [
    { label: 'Total Sales', value: formatINR(metrics.totalSales), color: 'text-primary' },
    { label: 'Total Orders', value: metrics.totalOrders, color: 'text-dark' },
    { label: 'Pending Orders', value: metrics.pendingOrders, color: 'text-warning' },
    { label: 'Delivered Orders', value: metrics.deliveredOrders, color: 'text-success' },
    { label: 'Cancelled Orders', value: metrics.cancelledOrders, color: 'text-danger' },
    { label: 'Total Customers', value: metrics.totalCustomers, color: 'text-dark' },
    { label: 'Total Products', value: metrics.totalProducts, color: 'text-dark' },
  ];

  return (
    <div>
      <h2 className="fw-bold mb-4">Dashboard Overview</h2>

      <div className="row g-3 mb-4">
        {kpis.map((k) => (
          <div className="col-6 col-md-4 col-xl-3" key={k.label}>
            <div className="np-card p-3">
              <div className="small text-secondary fw-semibold">{k.label}</div>
              <div className={`fs-3 fw-bold mt-1 ${k.color}`}>{k.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <div className="np-card p-4 h-100">
            <h5 className="fw-bold mb-3">Revenue Overview</h5>
            <Bar data={chartData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
          </div>
        </div>
        <div className="col-lg-4">
          <div className="np-card p-4 h-100">
            <h5 className="fw-bold mb-3">Best-Selling Products</h5>
            <div className="d-flex flex-column gap-3">
              {bestSellers.map((p) => (
                <div key={p._id} className="d-flex justify-content-between align-items-center small">
                  <div>
                    <div className="fw-semibold">{p.name}</div>
                    <div className="text-secondary">{p.soldCount} sold • Stock: {p.stock}</div>
                  </div>
                  <span className="fw-bold">{formatINR(p.sellingPrice)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="np-card p-4">
        <h5 className="fw-bold mb-3">Recent Orders</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o._id}>
                  <td className="fw-bold">{o.orderNumber}</td>
                  <td>{o.shippingAddress?.fullName}</td>
                  <td className="fw-semibold">{formatINR(o.totalAmount)}</td>
                  <td>{o.paymentMethod} ({o.paymentStatus})</td>
                  <td><span className="badge bg-primary">{o.orderStatus}</span></td>
                  <td>{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
