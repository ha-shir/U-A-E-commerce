import { Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { ToastProvider } from './context/ToastContext';
import AdminLayout from './layouts/AdminLayout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import ProductsPage from './pages/ProductsPage';
import CategoriesPage from './pages/CategoriesPage';
import OrdersPage from './pages/OrdersPage';
import {
  InventoryPage,
  CustomersPage,
  PaymentsPage,
  CouponsPage,
  ShippingPage,
} from './pages/OperationsPages';
import {
  BannersPage,
  HomepageCmsPage,
  CollectionsPage,
  ReviewsPage,
  SettingsPage,
  TestimonialsPage,
} from './pages/CmsAndSettingsPages';
import FabricShowcasePage from './pages/FabricShowcasePage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

function ProtectedRoute({ children }) {
  const { admin, loading } = useAdminAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs uppercase tracking-[0.2em]">
        Loading Atelier Console...
      </div>
    );
  }
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function AdminApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AdminAuthProvider>
          <Routes>
            <Route path="login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="collections" element={<CollectionsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="shipping" element={<ShippingPage />} />
              <Route path="coupons" element={<CouponsPage />} />
              <Route path="banners" element={<BannersPage />} />
              <Route path="testimonials" element={<TestimonialsPage />} />
              <Route path="fabric-showcase" element={<FabricShowcasePage />} />
              <Route path="homepage-cms" element={<HomepageCmsPage />} />
              <Route path="reviews" element={<ReviewsPage />} />
              <Route path="reports" element={<OverviewPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </AdminAuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
