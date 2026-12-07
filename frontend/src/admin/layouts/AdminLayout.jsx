import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Layers,
  Boxes,
  ShoppingCart,
  Users,
  CreditCard,
  BarChart3,
  Settings,
  Image,
  Quote,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/collections', label: 'Collections', icon: Layers },
  { to: '/admin/banners', label: 'Hero Banners', icon: Image },
  { to: '/admin/testimonials', label: 'Testimonials', icon: Quote },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: enquiryMeta } = useQuery({
    queryKey: ['admin-enquiries'],
    queryFn: async () => (await api.get('/admin/enquiries')).data.data,
    refetchInterval: 20000,
  });
  const unreadEnquiries = enquiryMeta?.unreadCount || 0;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#282521]/10">
      <div className="px-6 py-5 border-b border-[#282521]/10 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <img
              src="/images/logo-emblem.png"
              alt=""
              className="h-9 w-auto object-contain shrink-0"
            />
            <img
              src="/images/logo-text.png"
              alt="U & A CREATIONS by Angel Rose"
              className="h-6 w-auto object-contain"
            />
          </div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#AD9065] mt-1.5">Admin Atelier</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-[#282521]/60"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium tracking-[0.04em] transition-colors ${
                  isActive
                    ? 'bg-[#282521] text-[#F8F5EF]'
                    : 'text-[#282521]/75 hover:bg-[#F7F6F3] hover:text-[#282521]'
                }`
              }
            >
              <Icon className="w-4 h-4 stroke-[1.6]" />
              <span className="flex-1">{item.label}</span>
              {item.to === '/admin/orders' && unreadEnquiries > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#651728] text-white text-[10px] font-semibold">
                  {unreadEnquiries} New
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#282521]/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#282521] truncate">{admin?.name}</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#AD9065]">{admin?.role}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          title="Sign out"
          className="p-2 text-[#282521]/60 hover:text-red-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F6F3]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#282521]/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-[#FFFFFF] border-b border-[#282521]/10 px-4 py-3 flex items-center justify-between">
          <button type="button" onClick={() => setMobileOpen(true)} className="p-1.5 text-[#282521]">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="/images/logo-emblem.png"
              alt=""
              className="h-8 w-auto object-contain"
            />
            <img
              src="/images/logo-text.png"
              alt="U & A CREATIONS"
              className="h-5 w-auto object-contain"
            />
          </div>
          <div className="w-7" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
