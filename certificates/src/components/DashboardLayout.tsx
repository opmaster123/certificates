import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Award,
  FileText,
  BookOpen,
  User,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';

const navItems = [
  { icon: FileText, label: 'الاختبارات', path: '/tests', tourId: 'nav-tests' },
  { icon: ShoppingCart, label: 'السلة', path: '/tests?cart=open', tourId: 'nav-cart' },
  { icon: BookOpen, label: 'شهاداتي', path: '/certificates', tourId: 'nav-certificates' },
  { icon: User, label: 'الملف الشخصي', path: '/profile', tourId: 'nav-profile' },
  // { icon: LayoutDashboard, label: "لوحة التحكم", path: "/dashboard" },
  // { icon: Award, label: "شهاداتي", path: "/certifications" },
  // { icon: Sparkles, label: "جرب المنصة", path: "/trial" },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const userName = user ? `${user.firstName} ${user.secondName} ${user.thirdName} ${user.lastName}` : '';
  const userInitials = user ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase() : '';

  return (
    <div className="flex min-h-screen bg-background" dir="rtl">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-64 transform gradient-hero transition-transform duration-300 lg:relative lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex items-center justify-between p-5 border-b border-sidebar-border">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card p-1.5 shadow-sm">
                <img
                  src="/logo-pic-nobg.png"
                  alt="خطى للتدريب والاستشارات"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="text-lg font-heading font-bold text-sidebar-foreground">
                خطى للتدريب والاستشارات
              </span>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-sidebar-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* User */}
          <div className="p-5 border-b border-sidebar-border">
            <div className="flex items-center gap-3">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={userName}
                  className="h-10 w-10 rounded-full object-cover border border-sidebar-accent"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground font-heading font-bold">
                  {userInitials}
                </div>
              )}
              <div>
                <div className="text-sm font-semibold text-sidebar-foreground">{userName}</div>
                <div className="text-xs text-sidebar-foreground/60">{user?.jobTitle}</div>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 p-3 space-y-1" data-tour="nav-menu">
            {navItems.map((item) => {
              const isCartQueryOpen =
                location.pathname === '/tests' &&
                ['open', 'true', '1'].includes(new URLSearchParams(location.search).get('cart') || '');
              const isActive =
                item.path === '/tests?cart=open'
                  ? isCartQueryOpen
                  : item.path === '/tests'
                    ? location.pathname === '/tests' && !isCartQueryOpen
                    : location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-tour={item.tourId}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition-colors ${
                    isActive
                      ? 'bg-sidebar-accent text-sidebar-primary font-semibold'
                      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                  {item.path === '/certificates' && user?.hasFreeSmallCert && (
                    <span className="mr-auto rounded-full bg-secondary/20 border border-secondary/40 text-sidebar-foreground px-2 py-0.5 text-[10px] font-bold">
                      مجانية
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="p-3 border-t border-sidebar-border">
            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
            >
              <LogOut className="h-5 w-5" />
              تسجيل الخروج
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex flex-1 flex-col">
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => {
            const isCartQueryOpen =
              location.pathname === '/tests' &&
              ['open', 'true', '1'].includes(new URLSearchParams(location.search).get('cart') || '');
            const isActive =
              item.path === '/tests?cart=open'
                ? isCartQueryOpen
                : item.path === '/tests'
                  ? location.pathname === '/tests' && !isCartQueryOpen
                  : location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors min-w-[56px] ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <div className="relative">
                  <item.icon className={`h-5 w-5 ${isActive ? 'text-primary' : ''}`} />
                  {item.path === '/certificates' && user?.hasFreeSmallCert && (
                    <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-secondary" />
                  )}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default DashboardLayout;
