import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { testVariantsService } from '@/services/test-variants';
import { authService } from '@/services/auth';
import {
  calculateBundlePricing,
  CURRENCY_LABEL,
  FREE_CERTIFICATE_TOPIC,
  TIER_METRICS,
  type TierName,
} from '@shared/pricing';
import type { ActiveBundleLock } from '@shared/dtos-and-types';
import {
  Search,
  Clock,
  FileText,
  Award,
  LayoutGrid,
  List,
  X,
  ShoppingCart,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Check,
  CreditCard,
  Compass,
  ArrowLeft,
  Percent,
  HelpCircle,
  ShieldCheck,
  Mail,
  Gift,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/components/DashboardLayout';
import { startFullBigTour } from '@/services/tour';

const chipFilters = ['CIA', 'CMA', 'CPA', 'CFE', 'CISA'];

type SortOption = 'default' | 'title-asc' | 'price-asc' | 'hours-desc' | 'questions-desc';

const certColor = (c: string) => {
  if (c === 'CIA') return 'bg-primary/10 text-primary border border-primary/25';
  if (c === 'CMA') return 'bg-secondary/15 text-foreground border border-secondary/35';
  if (c === 'CPA') return 'bg-accent/20 text-accent-foreground border border-accent/40';
  if (c === 'CFE') return 'bg-destructive/10 text-destructive border border-destructive/25';
  return 'bg-success/15 text-foreground border border-success/35';
};

const formatTestsCount = (count: number) => {
  if (count === 1) return 'عرض اختبار واحد';
  if (count === 2) return 'عرض اختبارين';
  if (count >= 3 && count <= 10) return `عرض ${count} اختبارات`;
  return `عرض ${count} اختباراً`;
};

const Tests = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isCartOpen = ['open', 'true', '1'].includes(searchParams.get('cart') || '');
  const setIsCartOpen = (open: boolean) => {
    setSearchParams(
      (prev) => {
        const currentlyOpen = ['open', 'true', '1'].includes(prev.get('cart') || '');
        if (currentlyOpen === open) return prev;
        const next = new URLSearchParams(prev);
        if (open) {
          next.set('cart', 'open');
        } else {
          next.delete('cart');
        }
        return next;
      },
      { replace: true }
    );
  };
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [activeChips, setActiveChips] = useState<Set<string>>(new Set());
  const [testVariants, setTestVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const fetchSeqRef = useRef(0);

  const [showCpeInfo, setShowCpeInfo] = useState(false);

  // Cart State (survives refresh)
  const [cart, setCart] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('certificates_cart');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.map((item) => {
            const tier = item.tierName?.toUpperCase() as TierName;
            if (tier && TIER_METRICS[tier]) {
              return { ...item, price: TIER_METRICS[tier].price };
            }
            return item;
          })
        : [];
    } catch {
      return [];
    }
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState<any | null>(null);

  // Confirmed Bundle state (synced to backend)
  const [confirmedBundle, setConfirmedBundle] = useState<ActiveBundleLock | null>(null);
  const [takenTests, setTakenTests] = useState<string[]>([]);
  const [, setIsLocked] = useState(false);

  const [permanentPassed] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('certificates_passed_tests');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [addingVariantId, setAddingVariantId] = useState<string | null>(null);
  const [removingVariantId, setRemovingVariantId] = useState<string | null>(null);

  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    localStorage.setItem('certificates_cart', JSON.stringify(cart));
  }, [cart]);

  // Synchronize active bundle state directly from user context
  useEffect(() => {
    if (user?.activeBundle) {
      setConfirmedBundle(user.activeBundle);
      const finishedIds = user.activeBundle.tests
        ? user.activeBundle.tests.filter((t: any) => t.finished).map((t: any) => t.variantId)
        : [];
      setTakenTests(finishedIds);
      setIsLocked(true);
    } else {
      setConfirmedBundle(null);
      setTakenTests([]);
      setIsLocked(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchTestVariants = async (pageToFetch: number, isInitial = false) => {
    const seq = ++fetchSeqRef.current;
    if (isInitial) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    const certParam = Array.from(activeChips).join(',');
    const res = await testVariantsService.getTestVariants({
      page: pageToFetch,
      cert: certParam || undefined,
      search: debouncedSearch.trim() || undefined,
      sort: sortBy !== 'default' ? sortBy : undefined,
    });

    if (seq !== fetchSeqRef.current) return;

    const items = res?.items || res?.data || (Array.isArray(res) ? res : []);
    const more = res?.hasMore ?? false;
    const total = res?.total ?? items.length;

    if (isInitial) {
      setTestVariants(items);
    } else {
      setTestVariants((prev) => {
        const existingIds = new Set(prev.map((v: any) => v.id));
        const newItems = items.filter((v: any) => !existingIds.has(v.id));
        return [...prev, ...newItems];
      });
    }

    setHasMore(more);
    setTotalCount(total);
    setPage(pageToFetch);
    setLoading(false);
    setLoadingMore(false);
  };

  useEffect(() => {
    refreshUser();
  }, []);

  useEffect(() => {
    fetchTestVariants(1, true);
  }, [activeChips, debouncedSearch, sortBy]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    fetchTestVariants(page + 1, false);
  };

  const toggleChip = (chip: string) => {
    setActiveChips((prev) => {
      const next = new Set(prev);
      if (next.has(chip)) {
        next.delete(chip);
      } else {
        next.add(chip);
      }
      return next;
    });
  };

  // Group variants by testId
  const groupedTests = useMemo(() => {
    const grouped: Record<
      string,
      {
        id: string;
        title: string;
        arabicTitle?: string;
        englishTitle?: string;
        desc: string;
        cert: string;
        variants: any[];
      }
    > = {};

    testVariants.forEach((variant) => {
      const test = variant.test;
      if (!test) return;
      if (!grouped[test.id]) {
        grouped[test.id] = {
          id: test.id,
          title: test.arabicTitle || test.englishTitle || test.title || 'اختبار التقييم',
          arabicTitle: test.arabicTitle,
          englishTitle: test.englishTitle,
          desc: test.desc,
          cert: test.cert,
          variants: [],
        };
      }
      grouped[test.id].variants.push(variant);
    });

    const tierOrder: Record<string, number> = {
      SMALL: 1,
      small: 1,
      MEDIUM: 2,
      medium: 2,
      LARGE: 3,
      large: 3,
    };

    return Object.values(grouped).map((group) => {
      group.variants.sort((a, b) => (tierOrder[a.tierName] || 0) - (tierOrder[b.tierName] || 0));
      return group;
    });
  }, [testVariants]);

  // Backend handles filtering, sorting, and test-level pagination across all pages
  const filteredGroupedTests = groupedTests;

  const getCartItemTitle = (item: any) => {
    const foundByVariant = testVariants.find((v: any) => v.id === item.variantId);
    if (foundByVariant?.test) {
      const full =
        foundByVariant.test.arabicTitle ||
        foundByVariant.test.englishTitle ||
        foundByVariant.test.title;
      if (full) return full;
    }

    const foundGroup = groupedTests.find(
      (g: any) => g.id === item.testId || g.variants.some((v: any) => v.id === item.variantId)
    );
    if (foundGroup) {
      const full = foundGroup.arabicTitle || foundGroup.title || foundGroup.englishTitle;
      if (full) return full;
    }

    if (item.arabicTitle) return item.arabicTitle;
    if (item.testTitle && item.testTitle !== 'اختبار التقييم' && item.testTitle !== 'undefined') {
      return item.testTitle;
    }
    if (item.englishTitle) return item.englishTitle;
    if (item.title) return item.title;

    return item.testTitle || item.arabicTitle || item.englishTitle || 'اختبار التقييم';
  };

  // Auto-heal any cart items missing titles from previous sessions
  useEffect(() => {
    if (testVariants.length > 0 && cart.length > 0) {
      let changed = false;
      const updated = cart.map((item) => {
        const found = testVariants.find((v: any) => v.id === item.variantId);
        if (found?.test) {
          const fullTitle = found.test.arabicTitle || found.test.englishTitle || found.test.title;
          if (fullTitle && item.testTitle !== fullTitle) {
            changed = true;
            return {
              ...item,
              testTitle: fullTitle,
              arabicTitle: found.test.arabicTitle || item.arabicTitle,
              englishTitle: found.test.englishTitle || item.englishTitle,
              cert: found.test.cert || item.cert,
            };
          }
        }
        return item;
      });
      if (changed) {
        setCart(updated);
      }
    }
  }, [testVariants]);

  const addToCart = (item: any) => {
    const title = getCartItemTitle(item);
    const itemWithTitle = { ...item, testTitle: title };
    setCart((prev) => {
      if (prev.some((i) => i.variantId === item.variantId)) return prev;
      return [...prev, itemWithTitle];
    });
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const clearCart = () => {
    if (cart.length === 0) return;
    setCart([]);
    localStorage.removeItem('certificates_cart');
  };

  // Handle Escape key and body scroll lock when side-by-side pricing modal + cart is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isModalOpen) {
        setIsModalOpen(false);
      }
    };
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const {
    totalHours: totalCartHours,
    originalPrice: totalCartPrice,
    discountPercentage,
    discountedPrice: discountedCartPrice,
    discountAmount: cartDiscountAmount,
  } = calculateBundlePricing(cart);

  const isBundleCompleted = !!(
    confirmedBundle &&
    confirmedBundle.tests &&
    confirmedBundle.tests.length > 0 &&
    confirmedBundle.tests.every((t: any) => takenTests.includes(t.variantId))
  );

  // Detect Bundle Completion
  useEffect(() => {
    if (confirmedBundle && confirmedBundle.tests && confirmedBundle.tests.length > 0) {
      const allFinished = confirmedBundle.tests.every((t: any) => takenTests.includes(t.variantId));
      if (allFinished) {
        const hasShown = localStorage.getItem(
          `certificates_bundle_congrats_shown_${confirmedBundle.id}`
        );
        if (!hasShown) {
          setIsCompletionModalOpen(true);
          localStorage.setItem(`certificates_bundle_congrats_shown_${confirmedBundle.id}`, 'true');
        }
      }
    }
  }, [confirmedBundle, takenTests]);

  const handleConfirmBundle = async () => {
    if (!user) {
      toast({
        title: 'تسجيل الدخول مطلوب',
        description: 'يجب تسجيل الدخول أو إنشاء حساب أولاً لتأكيد حجز الباقة والبدء في الاختبارات.',
        variant: 'destructive',
      });
      setIsConfirmModalOpen(false);
      navigate('/login?redirect=/tests');
      return;
    }

    const variantIds = cart
      .map((item) => item.variantId || item.id)
      .filter((id) => typeof id === 'string' && id.trim().length > 0);

    const firstCartVariantId = cart[0]?.variantId || cart[0]?.id || variantIds[0];

    if (variantIds.length === 0) {
      if (confirmedBundle?.tests && confirmedBundle.tests.length > 0) {
        const firstActiveTest =
          confirmedBundle.tests.find((t: any) => !takenTests.includes(t.variantId)) ||
          confirmedBundle.tests[0];
        if (firstActiveTest?.variantId) {
          setIsConfirmModalOpen(false);
          setIsModalOpen(false);
          navigate(`/test/${firstActiveTest.variantId}`);
          return;
        }
      }

      toast({
        title: 'السلة فارغة',
        description: 'يرجى إضافة اختبارات صالحة إلى السلة أولاً.',
        variant: 'destructive',
      });
      setIsConfirmModalOpen(false);
      return;
    }

    setIsConfirming(true);

    try {
      const res = await testVariantsService.confirmBundle(variantIds);

      const targetVariantId =
        res?.items?.[0]?.testVariantId ||
        res?.items?.[0]?.testVariant?.id ||
        res?.tests?.[0]?.variantId ||
        firstCartVariantId;

      setCart([]);
      localStorage.removeItem('certificates_cart');
      setIsConfirmModalOpen(false);
      setIsModalOpen(false);

      toast({
        title: 'تم تأكيد حجز باقة الاختبارات!',
        description: 'جاري الانتقال إلى أول اختبار في الباقة...',
      });

      try {
        await refreshUser();
      } catch {
        // ignore
      }

      if (targetVariantId) {
        navigate(`/test/${targetVariantId}`);
        setTimeout(() => {
          if (window.location.pathname !== `/test/${targetVariantId}`) {
            window.location.href = `/test/${targetVariantId}`;
          }
        }, 200);
        return;
      }
      setIsCartOpen(false);
    } catch {
      setIsConfirmModalOpen(false);
      if (firstCartVariantId) {
        navigate(`/test/${firstCartVariantId}`);
        return;
      }
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancelBundle = async () => {
    const res = await authService.cancelActive();
    if (res) {
      setConfirmedBundle(null);
      setTakenTests([]);
      setIsLocked(false);
      setIsCancelModalOpen(false);
      setIsModalOpen(false);
      setIsCartOpen(false);
      toast({
        title: 'تم إلغاء حجز الباقة',
        description: 'تم إلغاء الباقة وحذف جميع التقدم المحرز في الاختبارات المشمولة بها.',
        variant: 'destructive',
      });
      await refreshUser();
    }
  };

  const handleAddToActiveBundle = async (variant: any) => {
    if (!variant?.id) return;
    setAddingVariantId(variant.id);
    try {
      const updated = await testVariantsService.addBundleItem(variant.id);
      if (updated) {
        await refreshUser();
        toast({
          title: 'تمت الإضافة إلى باقتك النشطة',
          description: `تمت إضافة ${selectedTest?.title || ''} (${variant.hours} ساعات CPE) وتحديث الخصم تلقائياً.`,
        });
      }
    } finally {
      setAddingVariantId(null);
    }
  };

  const handleRemoveFromActiveBundle = async (variantId: string) => {
    if (!variantId) return;
    setRemovingVariantId(variantId);
    try {
      const updated = await testVariantsService.removeBundleItem(variantId);
      if (updated) {
        await refreshUser();
        toast({
          title: 'تمت الإزالة من الباقة',
          description: 'تمت إزالة الاختبار غير المكتمل من باقتك النشطة وتحديث الإجمالي.',
        });
      }
    } finally {
      setRemovingVariantId(null);
    }
  };

  const hoursByCert = cart.reduce<Record<string, number>>((acc, item) => {
    acc[item.cert] = (acc[item.cert] || 0) + item.hours;
    return acc;
  }, {});

  const renderCartContent = () => {
    if (confirmedBundle) {
      const activeDiscountAmount = confirmedBundle.originalPrice - confirmedBundle.discountedPrice;
      return (
        <>
          <div className="flex flex-col space-y-1.5 text-right border-b border-border pb-3.5">
            <h2 className="text-lg font-heading font-bold text-foreground flex items-center gap-2 justify-end">
              <span>باقة الاختبارات المحجوزة</span>
              <Lock className="h-4 w-4 text-primary animate-pulse" />
            </h2>
            <p className="text-sm text-foreground/90 font-medium text-right leading-relaxed">
              تابع تقدمك في اختبارات الباقة — يمكنك إضافة اختبارات جديدة في أي وقت لزيادة الخصم دون
              فقدان تقدمك.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto py-3.5 space-y-3">
            {/* Discount Tier Progress inside Active Bundle */}
            {confirmedBundle.totalHours < 10 ? (
              <div className="bg-accent/10 border border-accent/25 rounded-xl p-3 space-y-1.5 text-right">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-bold text-accent-foreground font-heading">
                    خصم 20% يبدأ من 10 ساعات
                  </span>
                  <span className="font-semibold text-muted-foreground text-xs font-mono">
                    {confirmedBundle.totalHours} / 10 س
                  </span>
                </div>
                <div className="w-full bg-accent/20 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-accent h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (confirmedBundle.totalHours / 10) * 100)}%` }}
                  />
                </div>
                <p className="text-[12px] text-foreground/90 leading-snug">
                  أضف{' '}
                  <strong className="text-foreground font-bold">
                    {10 - confirmedBundle.totalHours} ساعة إضافية
                  </strong>{' '}
                  إلى باقتك لتفعيل خصم 20% دون فقدان تقدمك!
                </p>
              </div>
            ) : confirmedBundle.totalHours < 20 ? (
              <div className="bg-success/10 border border-success/25 rounded-xl p-3 space-y-1.5 text-right">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-bold text-foreground font-heading">
                    تم تفعيل خصم 20%!
                  </span>
                  <span className="font-semibold text-muted-foreground text-xs font-mono">
                    {confirmedBundle.totalHours} / 20 س
                  </span>
                </div>
                <div className="w-full bg-success/20 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-success h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, ((confirmedBundle.totalHours - 10) / 10) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-[12px] text-foreground/90 leading-snug">
                  توفر حالياً{' '}
                  <strong className="text-success font-bold">
                    {activeDiscountAmount} {CURRENCY_LABEL}
                  </strong>
                  .
                  أضف{' '}
                  <strong className="text-foreground font-bold">
                    {20 - confirmedBundle.totalHours} ساعة أخرى
                  </strong>{' '}
                  للوصول لخصم 30%!
                </p>
              </div>
            ) : (
              <div className="bg-primary/10 border border-primary/25 rounded-xl p-3 flex items-center justify-between text-right gap-2">
                <div className="space-y-0.5">
                  <div className="font-bold text-primary text-sm font-heading">
                    الخصم الأقصى مفعل (30%)!
                  </div>
                  <p className="text-[12px] text-foreground/90">
                    إجمالي التوفير:{' '}
                    <strong className="text-success font-bold">
                      {activeDiscountAmount} {CURRENCY_LABEL}
                    </strong>
                  </p>
                </div>
                <Badge className="bg-primary text-primary-foreground text-xs font-bold px-2.5 py-0.5 shrink-0">
                  30% خصم
                </Badge>
              </div>
            )}

            {/* Progress Stats */}
            <div className="bg-muted/30 border border-border rounded-xl p-3.5 space-y-2 text-right">
              <div className="flex justify-between items-center text-[13px] font-semibold">
                <span className="text-foreground/90">حالة إنجاز الباقة:</span>
                <span className="text-foreground font-bold">
                  {
                    confirmedBundle.tests.filter((t: any) => takenTests.includes(t.variantId))
                      .length
                  }{' '}
                  من {confirmedBundle.tests.length} اختبارات
                </span>
              </div>
              {/* Progress Bar */}
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full gradient-primary transition-all duration-500 rounded-full"
                  style={{
                    width: `${(confirmedBundle.tests.filter((t: any) => takenTests.includes(t.variantId)).length / confirmedBundle.tests.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="content-start items-start space-y-2.5">
              {confirmedBundle.tests.map((item: any) => {
                const isCompleted = takenTests.includes(item.variantId);
                const canRemoveUnfinished = !isCompleted && confirmedBundle.tests.length > 1;
                return (
                  <div
                    key={item.variantId}
                    className={cn(
                      'flex items-start justify-between gap-2.5 p-3 rounded-xl border transition-all duration-200 shadow-sm',
                      isCompleted
                        ? 'border-success/30 bg-success/5'
                        : 'border-border bg-muted/10 hover:bg-muted/20'
                    )}
                  >
                    <div className="flex flex-col items-start gap-1.5 shrink-0">
                      {isCompleted ? (
                        <Badge className="bg-success/10 text-success border-success/20 text-xs px-2 py-0.5 mt-0.5 flex items-center gap-1 font-sans">
                          <Check className="h-3.5 w-3.5" />
                          مكتمل
                        </Badge>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Button
                            asChild
                            size="sm"
                            className="gradient-primary border-0 text-primary-foreground hover:opacity-90 text-[13px] font-bold h-8 px-3 rounded-lg font-heading"
                            onClick={() => {
                              setIsModalOpen(false);
                            }}
                          >
                            <Link to={`/test/${item.variantId}`}>ابدأ الآن</Link>
                          </Button>
                          {canRemoveUnfinished && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={removingVariantId === item.variantId}
                              onClick={() => handleRemoveFromActiveBundle(item.variantId)}
                              title="إزالة هذا الاختبار من الباقة"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 text-right min-w-0">
                      <Badge
                        className={`${certColor(item.cert)} text-xs font-bold px-2 py-0.5 mb-1`}
                      >
                        {item.cert}
                      </Badge>
                      <h4 className="font-heading font-bold text-[15px] text-foreground leading-snug break-words">
                        {getCartItemTitle(item)}
                      </h4>
                      <div className="flex flex-wrap items-center gap-3 justify-end mt-1.5 text-[13px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {item.duration} دقيقة
                        </span>
                        <span className="flex items-center gap-1">
                          <Award className="h-3.5 w-3.5" /> {item.hours} ساعة CPE
                        </span>
                      </div>
                    </div>

                    <div className="text-left font-heading font-bold text-[15px] text-primary pt-0.5 min-w-[68px] whitespace-nowrap">
                      {item.price} {CURRENCY_LABEL}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border pt-3.5 mt-auto space-y-2.5">
            <div className="space-y-1.5 text-right">
              <div className="flex justify-between items-center text-sm">
                <span className="text-foreground/90 font-semibold">ساعات CPE الإجمالية:</span>
                <span className="font-bold text-foreground">{confirmedBundle.totalHours} ساعة</span>
              </div>
              {confirmedBundle.discountPercentage > 0 && (
                <>
                  <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <span>السعر الأصلي:</span>
                    <span className="line-through">
                      {confirmedBundle.originalPrice} {CURRENCY_LABEL}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm text-success font-semibold">
                    <span>خصم الباقة ({confirmedBundle.discountPercentage}%):</span>
                    <span>
                      -{activeDiscountAmount} {CURRENCY_LABEL}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between items-center text-base font-bold border-t border-border/40 pt-2">
                <span className="text-foreground">القيمة الإجمالية للباقة:</span>
                <span className="text-primary font-black text-lg">
                  {confirmedBundle.discountedPrice} {CURRENCY_LABEL}
                </span>
              </div>
            </div>

            {isBundleCompleted ? (
              <Button
                onClick={() => {
                  setIsModalOpen(false);
                  navigate('/payment');
                }}
                className="w-full h-11 gradient-primary text-primary-foreground font-heading font-bold text-[15px] rounded-xl shadow-md hover:opacity-95 transition-opacity flex items-center justify-center gap-1.5"
              >
                <CreditCard className="h-4 w-4" /> الانتقال إلى الدفع وإصدار الشهادات
              </Button>
            ) : null}

            <Button
              variant={isBundleCompleted ? 'outline' : 'destructive'}
              className={`w-full h-10 ${
                isBundleCompleted
                  ? 'border-destructive/30 text-destructive hover:bg-destructive/10'
                  : ''
              } font-heading font-bold text-sm rounded-xl transition-colors`}
              onClick={() => setIsCancelModalOpen(true)}
            >
              <Trash2 className="ml-1 h-4 w-4" /> إلغاء حجز الباقة والبدء من جديد
            </Button>
            <p className="text-[13px] text-destructive text-center leading-relaxed font-semibold">
              انتبه: إلغاء الباقة بالكامل سيؤدي إلى فقدان التقدم المحرز في الاختبارات التي أكملتها
              ضمنها.
            </p>
          </div>
        </>
      );
    }

    return (
      <>
        <div className="flex flex-col space-y-1.5 text-right border-b border-border pb-3.5">
          <div className="flex items-center justify-between gap-2 pl-6">
            <h2 className="text-lg font-heading font-bold text-foreground flex items-center gap-2 justify-end">
              <span>سلة الاختبارات المختارة</span>
              <ShoppingCart className="h-4 w-4 text-primary" />
            </h2>
            {cart.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-[13px] text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2.5 flex items-center gap-1 font-heading font-bold rounded-lg transition-colors"
                onClick={clearCart}
                title="حذف جميع العناصر من السلة"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>حذف الكل</span>
              </Button>
            )}
          </div>
          <p className="text-sm text-foreground/90 font-medium text-right leading-relaxed">
            اجمع اختباراتك في باقة للحصول على خصم حتى 30%، ثم أكد الطلب للبدء.
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-muted-foreground">
            <ShoppingCart className="h-12 w-12 text-muted-foreground/30 mb-3 stroke-[1.2]" />
            <p className="text-base font-heading font-bold text-foreground">السلة فارغة حالياً</p>
            <p className="text-sm text-foreground/90 mt-1.5 text-center max-w-[260px] leading-relaxed">
              تصفح الاختبارات وأضف 10+ ساعات للحصول على خصم 20% أو 20+ ساعة للحصول على خصم 30%.
            </p>
          </div>
        ) : (
          <>
            {/* Dynamic Discount Tier Banner */}
            <div className="pt-2.5 pb-1">
              {totalCartHours < 10 ? (
                <div className="bg-accent/10 border border-accent/25 rounded-xl p-3 space-y-1.5 text-right">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-bold text-accent-foreground flex items-center gap-1 font-heading">
                      خصم 20% يبدأ من 10 ساعات
                    </span>
                    <span className="font-semibold text-muted-foreground text-xs font-mono">
                      {totalCartHours} / 10 س
                    </span>
                  </div>
                  <div className="w-full bg-accent/20 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-accent h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (totalCartHours / 10) * 100)}%` }}
                    />
                  </div>
                  <p className="text-[13px] text-foreground/90 leading-snug">
                    أضف{' '}
                    <strong className="text-foreground font-bold">
                      {10 - totalCartHours} ساعة إضافية
                    </strong>{' '}
                    لتفعيل خصم 20% على كامل الباقة!
                  </p>
                </div>
              ) : totalCartHours < 20 ? (
                <div className="bg-success/10 border border-success/25 rounded-xl p-3 space-y-1.5 text-right">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-bold text-foreground flex items-center gap-1 font-heading">
                      تم تفعيل خصم 20%!
                    </span>
                    <span className="font-semibold text-muted-foreground text-xs font-mono">
                      {totalCartHours} / 20 س
                    </span>
                  </div>
                  <div className="w-full bg-success/20 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-success h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, ((totalCartHours - 10) / 10) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="text-[13px] text-foreground/90 leading-snug">
                    أنت توفر الآن{' '}
                    <strong className="text-success font-bold">
                      {cartDiscountAmount} {CURRENCY_LABEL}
                    </strong>
                    .
                    أضف{' '}
                    <strong className="text-foreground font-bold">
                      {20 - totalCartHours} ساعة أخرى
                    </strong>{' '}
                    للحصول على أعلى خصم (30%)!
                  </p>
                </div>
              ) : (
                <div className="bg-primary/10 border border-primary/25 rounded-xl p-3 flex items-center justify-between text-right gap-2">
                  <div className="space-y-0.5">
                    <div className="font-bold text-primary text-sm flex items-center gap-1 font-heading">
                      الخصم الأقصى مفعل (30%)!
                    </div>
                    <p className="text-[13px] text-foreground/90">
                      تم تطبيق أعلى نسبة خصم للباقات. إجمالي التوفير:{' '}
                      <strong className="text-success font-bold">
                        {cartDiscountAmount} {CURRENCY_LABEL}
                      </strong>
                    </p>
                  </div>
                  <Badge className="bg-primary text-primary-foreground text-xs font-bold px-2.5 py-0.5 shrink-0">
                    30% خصم
                  </Badge>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-2 pr-1 content-start items-start space-y-2.5">
              {cart.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-start justify-between gap-2.5 p-3 rounded-xl border border-border bg-muted/10 hover:bg-muted/30 transition-all duration-200 shadow-sm"
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg h-8 w-8 mt-0.5 transition-colors"
                    onClick={() => removeFromCart(item.variantId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>

                  <div className="flex-1 text-right min-w-0">
                    <Badge className={`${certColor(item.cert)} text-xs font-bold px-2 py-0.5 mb-1`}>
                      {item.cert}
                    </Badge>
                    <h4 className="font-heading font-bold text-[15px] text-foreground leading-snug break-words">
                      {getCartItemTitle(item)}
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 justify-end mt-1.5 text-[13px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {item.duration} دقيقة
                      </span>
                      <span className="flex items-center gap-1">
                        <Award className="h-3.5 w-3.5" /> {item.hours} ساعة CPE
                      </span>
                    </div>
                  </div>

                  <div className="text-left font-heading font-bold text-[15px] text-primary pt-0.5 min-w-[68px] whitespace-nowrap">
                    {item.price} {CURRENCY_LABEL}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-3.5 mt-auto space-y-2.5">
              <div className="space-y-1.5 text-right">
                {Object.keys(hoursByCert).map((cert) => {
                  const hours = hoursByCert[cert] ?? 0;
                  return (
                    <div
                      key={cert}
                      className="flex justify-between items-center text-[13px] text-muted-foreground"
                    >
                      <span>ساعات {cert}:</span>
                      <span>{hours} ساعة</span>
                    </div>
                  );
                })}

                <div className="flex justify-between items-center text-sm border-t border-border/40 pt-2">
                  <span className="text-foreground/90 font-semibold">إجمالي ساعات CPE:</span>
                  <span className="font-bold text-foreground">{totalCartHours} ساعة</span>
                </div>

                {discountPercentage > 0 ? (
                  <>
                    <div className="flex justify-between items-center text-sm text-muted-foreground">
                      <span>السعر الأصلي:</span>
                      <span className="line-through">
                        {totalCartPrice} {CURRENCY_LABEL}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm text-foreground font-bold bg-success/10 px-2.5 py-1.5 rounded-lg border border-success/25">
                      <span className="flex items-center gap-1">
                        خصم الباقة ({discountPercentage}%):
                      </span>
                      <span className="text-success">
                        -{cartDiscountAmount} {CURRENCY_LABEL}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-base font-bold border-t border-border/40 pt-2">
                      <span className="text-foreground">الإجمالي النهائي المطلوب:</span>
                      <span className="text-primary font-black text-lg">
                        {discountedCartPrice} {CURRENCY_LABEL}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between items-center text-base font-bold border-t border-border/40 pt-2">
                    <span className="text-foreground">الإجمالي المطلوب:</span>
                    <span className="text-primary font-black text-lg">
                      {totalCartPrice} {CURRENCY_LABEL}
                    </span>
                  </div>
                )}
              </div>

              <Button
                data-tour="cart-confirm-button"
                className="w-full h-11 font-heading font-bold text-[15px] text-primary-foreground gradient-primary border-0 rounded-xl shadow-md shadow-primary/10 hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
                onClick={() => {
                  if (!user) {
                    toast({
                      title: 'تسجيل الدخول مطلوب',
                      description:
                        'يجب تسجيل الدخول أو إنشاء حساب أولاً لتأكيد حجز الباقة والبدء في الاختبارات.',
                      variant: 'destructive',
                    });
                    navigate('/login?redirect=/tests');
                    return;
                  }
                  if (cart.length === 0) {
                    toast({
                      title: 'السلة فارغة',
                      description: 'يرجى إضافة اختبارات إلى السلة أولاً.',
                      variant: 'destructive',
                    });
                    return;
                  }
                  setIsConfirmModalOpen(true);
                }}
                disabled={isConfirming}
              >
                {isConfirming ? (
                  <div className="flex items-center gap-2 justify-center">
                    <div className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    <span>جاري التأكيد والانتقال...</span>
                  </div>
                ) : (
                  <span>تأكيد حجز هذه الاختبارات</span>
                )}
              </Button>
            </div>
          </>
        )}
      </>
    );
  };

  const renderTestCard = (group: any, index: number) => {
    const baseVariant = group.variants[0] || {};
    const topVariant = group.variants[group.variants.length - 1] || baseVariant;
    const isAnyVariantInCart = group.variants.some((v: any) =>
      cart.some((item) => item.variantId === v.id)
    );
    const isList = viewMode === 'list';

    return (
      <div
        key={group.id}
        data-tour={index === 0 ? 'test-card-first' : undefined}
        className={cn(
          'rounded-2xl border border-border bg-card p-5 card-hover flex justify-between group cursor-pointer hover:border-primary/50 transition-all duration-300',
          isList ? 'flex-col sm:flex-row sm:items-center gap-5' : 'flex-col h-full'
        )}
        onClick={() => {
          setSelectedTest(group);
          setIsCartOpen(false);
          setIsModalOpen(true);
        }}
      >
        <div className={cn(isList ? 'flex-1 min-w-0' : '')}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={`${certColor(group.cert)} text-xs font-bold px-2.5 py-0.5`}>
                {group.cert}
              </Badge>
              {isAnyVariantInCart && (
                <Badge className="bg-success/15 text-foreground border border-success/35 text-xs font-bold px-2.5 py-0.5 flex items-center gap-1">
                  <Check className="h-3 w-3 text-success" />
                  في السلة
                </Badge>
              )}
            </div>

            {confirmedBundle ? (
              group.variants.some((v: any) =>
                confirmedBundle.tests.some((bt: any) => bt.variantId === v.id)
              ) ? (
                <Badge className="bg-success/15 text-foreground border border-success/35 flex items-center gap-1 text-xs font-semibold">
                  <Check className="h-3 w-3 text-success" />
                  مشمول بالباقة
                </Badge>
              ) : (
                <Badge className="bg-primary/10 text-primary border border-primary/25 flex items-center gap-1 text-xs font-semibold">
                  <Plus className="h-3 w-3" />
                  متاح للإضافة للباقة
                </Badge>
              )
            ) : (
              <span className="text-[13px] font-medium text-muted-foreground">
                {group.variants.length} باقات متاحة
              </span>
            )}
          </div>

          <h3 className="font-heading font-bold text-foreground text-lg sm:text-[19px] leading-snug group-hover:text-primary transition-colors">
            {group.title}
          </h3>
          <p className="mt-2 text-sm sm:text-[14.5px] text-foreground/90 font-medium line-clamp-2 leading-relaxed">
            {group.desc}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-foreground/90 border-t border-border/60 pt-3">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5 font-semibold">
                <Award className="h-4 w-4 text-primary shrink-0" />
                {baseVariant.hours} - {topVariant.hours} ساعات CPE
              </span>
              <span className="flex items-center gap-1.5 font-semibold">
                <Clock className="h-4 w-4 text-secondary shrink-0" />
                {baseVariant.duration} - {topVariant.duration} دقيقة
              </span>
            </div>
            <span className="font-heading font-bold text-[15px] sm:text-base text-primary">
              تبدأ من {baseVariant.price} {CURRENCY_LABEL}
            </span>
          </div>
        </div>

        <Button
          className={cn(
            'gradient-primary text-primary-foreground border-0 shadow-sm hover:opacity-95 transition-all duration-200 h-11 text-[15px] font-heading font-bold rounded-xl flex items-center justify-center gap-2 shrink-0',
            isList ? 'sm:w-48 w-full' : 'mt-4 w-full'
          )}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTest(group);
            setIsCartOpen(false);
            setIsModalOpen(true);
          }}
        >
          <span>اختر الباقة وابدأ</span>
          <ArrowLeft className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header + Cart Trigger */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-[26px] font-heading font-bold text-foreground">
                الاختبارات المتاحة
              </h1>
              <button
                type="button"
                onClick={() => setShowCpeInfo((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[13px] font-medium text-foreground/90 hover:text-primary hover:bg-primary/10 transition-colors"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>ما هي ساعات CPE؟</span>
              </button>
            </div>
            <p className="text-sm sm:text-[15px] text-foreground/90 font-medium leading-relaxed">
              كوّن باقتك المخصصة (اختبار واحد أو أكثر) لكسب ساعات التعليم المهني المستمر المعتمدة
              بخصم يصل إلى 30%
            </p>
            {showCpeInfo && (
              <div className="mt-2 rounded-xl border border-primary/25 bg-primary/5 p-3 text-sm text-foreground font-medium leading-relaxed max-w-2xl">
                <strong className="text-primary font-bold">
                  ساعات CPE (التعليم المهني المستمر):
                </strong>{' '}
                ساعات تدريب وتقييم معتمدة مطلوبة لتجديد الشهادات المهنية الدولية مثل CIA وCMA وCPA.
                يمكنك أداء الاختبار أولاً ثم الدفع لإصدار الشهادة وتثبيت تواريخها الرسمية فوراً.
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 self-stretch sm:self-auto justify-end">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-11 rounded-xl text-sm font-heading font-semibold text-muted-foreground hover:text-primary hover:bg-primary/10 gap-1.5 px-3"
            >
              <Link to="/contact">
                <Mail className="h-4 w-4" />
                <span>تواصل معنا</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-11 rounded-xl text-sm font-heading font-semibold text-muted-foreground hover:text-primary hover:bg-primary/10 gap-1.5 px-3"
            >
              <Link to="/policy">
                <ShieldCheck className="h-4 w-4" />
                <span>السياسات والخصوصية</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => startFullBigTour()}
              className="h-11 rounded-xl text-sm font-heading font-semibold text-primary hover:bg-primary/10 gap-1.5 px-3"
            >
              <Compass className="h-4 w-4" />
              <span>جولة المنصة</span>
            </Button>

            <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
              <SheetTrigger asChild>
                <Button
                  data-tour="cart-trigger"
                  variant="outline"
                  className={cn(
                    'relative flex items-center gap-3 bg-card px-4 py-2.5 h-auto rounded-xl transition-all shadow-sm hover:shadow-md group',
                    cart.length > 0 || confirmedBundle
                      ? 'border-primary/40 hover:border-primary'
                      : 'border-border hover:border-primary/40'
                  )}
                >
                  <div className="relative">
                    <ShoppingCart className="h-4 w-4 text-primary group-hover:scale-110 transition-transform duration-200" />
                    {(confirmedBundle ? confirmedBundle.tests.length : cart.length) > 0 && (
                      <span className="absolute -top-2 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                        {confirmedBundle ? confirmedBundle.tests.length : cart.length}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-heading font-bold text-foreground text-[13px] sm:text-sm">
                      {confirmedBundle ? 'الباقة المحجوزة' : 'سلة الباقة'}
                    </div>
                    <div className="text-muted-foreground text-xs sm:text-[13px] font-medium">
                      {confirmedBundle
                        ? `${confirmedBundle.totalHours} ساعة - ${confirmedBundle.discountedPrice} ${CURRENCY_LABEL}`
                        : discountPercentage > 0
                          ? `${totalCartHours} ساعة - ${discountedCartPrice} ${CURRENCY_LABEL} (خصم ${discountPercentage}%)`
                          : `${totalCartHours} ساعة - ${totalCartPrice} ${CURRENCY_LABEL}`}
                    </div>
                  </div>
                </Button>
              </SheetTrigger>

              <SheetContent
                className="w-full sm:max-w-md bg-card border-l border-border p-4 flex flex-col h-full text-right transition-all duration-300"
                side="right"
              >
                {renderCartContent()}
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Free Welcome Certificate Banner */}
        {user?.hasFreeSmallCert && (
          <Link
            to="/certificates"
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-secondary/35 bg-secondary/10 hover:bg-secondary/15 p-4 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground shadow-xs">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm sm:text-base font-heading font-bold text-foreground">
                  لديك شهادة مجانية (ساعتان CPE) بانتظارك!
                </p>
                <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed">
                  احصل على شهادتك المجانية في «{FREE_CERTIFICATE_TOPIC.arabicTitle}» (
                  {FREE_CERTIFICATE_TOPIC.cert}) بمجرد اجتياز الاختبار القصير من صفحة الشهادات.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-secondary text-secondary-foreground px-4 py-2 text-xs sm:text-sm font-heading font-bold shrink-0 self-end sm:self-center">
              <span>احصل عليها الآن</span>
              <ArrowLeft className="h-4 w-4" />
            </span>
          </Link>
        )}

        {/* Customer Value Strip: How It Works + Bundle Discounts */}
        {!confirmedBundle && (
          <div className="grid gap-3 md:grid-cols-4">
            <div className="md:col-span-3 rounded-2xl border border-border bg-card/80 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                  1
                </span>
                <div>
                  <p className="text-sm font-heading font-bold text-foreground">كوّن باقتك</p>
                  <p className="text-[13px] text-foreground/90 font-medium leading-snug mt-0.5">
                    أضف اختباراً واحداً أو عدة اختبارات للسلة — ويمكنك إضافة المزيد لاحقاً
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-foreground text-sm font-bold">
                  2
                </span>
                <div>
                  <p className="text-sm font-heading font-bold text-foreground">
                    أكمل التقييم الإلكتروني
                  </p>
                  <p className="text-[13px] text-foreground/90 font-medium leading-snug mt-0.5">
                    أسئلة اختيار من متعدد مع نتيجة فورية وتجربة مرنة
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success/15 text-foreground text-sm font-bold">
                  3
                </span>
                <div>
                  <p className="text-sm font-heading font-bold text-foreground">
                    ادفع وأصدر شهادتك
                  </p>
                  <p className="text-[13px] text-foreground/90 font-medium leading-snug mt-0.5">
                    توثيق QR فوري مع حرية تحديد تواريخ الشهادة
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className={cn(
                'rounded-2xl border p-3.5 text-right transition-all flex flex-col justify-center gap-1 cursor-pointer',
                discountPercentage > 0
                  ? 'border-success/35 bg-success/10 hover:bg-success/15'
                  : 'border-accent/35 bg-accent/10 hover:bg-accent/15'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'text-sm font-heading font-bold flex items-center gap-1.5',
                    discountPercentage > 0 ? 'text-foreground' : 'text-accent-foreground'
                  )}
                >
                  <Percent className="h-4 w-4 text-primary" />
                  {discountPercentage > 0
                    ? `خصم ${discountPercentage}% مفعل حالياً`
                    : 'وفر حتى 30% بالباقات'}
                </span>
              </div>
              <p className="text-[13px] text-foreground/90 font-medium leading-snug">
                {cart.length === 0
                  ? 'خصم 20% عند 10+ ساعات • خصم 30% عند 20+ ساعة'
                  : totalCartHours < 10
                    ? `لديك ${totalCartHours} س — أضف ${10 - totalCartHours} س لخصم 20%`
                    : totalCartHours < 20
                      ? `توفر ${cartDiscountAmount} ${CURRENCY_LABEL} — أضف ${20 - totalCartHours} س لخصم 30%`
                      : `حققت أعلى خصم! إجمالي التوفير ${cartDiscountAmount} ${CURRENCY_LABEL}`}
              </p>
            </button>
          </div>
        )}

        {confirmedBundle && isBundleCompleted && (
          <div
            className="bg-success/10 border border-success/30 text-foreground rounded-xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 animate-in fade-in duration-300 text-right"
            dir="rtl"
          >
            <div className="flex gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-success" />
              <div>
                <p className="font-heading font-bold text-sm text-foreground">
                  تهانينا! اكتملت جميع اختبارات باقتك بنجاح
                </p>
                <p className="text-[13px] mt-0.5 text-foreground/90 leading-relaxed">
                  لقد أنهيت جميع الاختبارات المشمولة في الباقة. يمكنك إتمام الدفع الآن لإصدار
                  الشهادات أو إضافة اختبارات أخرى لباقتك لزيادة نسبة الخصم.
                </p>
              </div>
            </div>
            <div className="flex gap-2 self-end sm:self-center">
              <Button
                size="sm"
                className="gradient-primary border-0 text-primary-foreground font-bold whitespace-nowrap shadow-sm font-heading h-10 text-sm px-4"
                onClick={() => navigate('/payment')}
              >
                <CreditCard className="ml-1.5 h-4 w-4" /> إتمام الدفع وإصدار الشهادات
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-border/60 hover:bg-muted whitespace-nowrap font-bold font-heading h-10 text-sm text-foreground px-4"
                onClick={() => setIsCartOpen(true)}
              >
                عرض التفاصيل
              </Button>
            </div>
          </div>
        )}

        {/* Search, Sort & View Controls */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الاختبار، التخصص، أو الموضوع..."
              className="pr-9 pl-8 h-10 text-sm text-foreground placeholder:text-muted-foreground rounded-xl bg-card border-border"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 justify-between md:justify-end">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="h-10 w-[185px] text-sm text-foreground rounded-xl bg-card border-border">
                <SelectValue placeholder="ترتيب حسب" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default" className="text-sm">
                  الترتيب الافتراضي
                </SelectItem>
                <SelectItem value="title-asc" className="text-sm">
                  الأبجدي (أ - ي)
                </SelectItem>
                <SelectItem value="price-asc" className="text-sm">
                  الأقل سعراً أولاً
                </SelectItem>
                <SelectItem value="hours-desc" className="text-sm">
                  الأعلى ساعات CPE
                </SelectItem>
                <SelectItem value="questions-desc" className="text-sm">
                  الأكثر أسئلة
                </SelectItem>
              </SelectContent>
            </Select>

            <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  viewMode === 'grid'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                aria-label="عرض شبكي"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  viewMode === 'list'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                aria-label="عرض قائمة"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Chip Filters + Result count */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div data-tour="filter-chips" className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              onClick={() => setActiveChips(new Set())}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-[13px] sm:text-sm font-semibold transition-all border duration-200',
                activeChips.size === 0
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/15'
                  : 'bg-card text-foreground/90 border-border hover:border-primary/50 hover:text-foreground'
              )}
            >
              الكل
            </button>
            {chipFilters.map((chip) => (
              <button
                key={chip}
                data-tour-chip={chip}
                data-tour={`filter-chip-${chip.toLowerCase()}`}
                onClick={() => toggleChip(chip)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-[13px] sm:text-sm font-semibold transition-all border duration-200',
                  activeChips.has(chip)
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/15'
                    : 'bg-card text-foreground/90 border-border hover:border-primary/50 hover:text-foreground'
                )}
              >
                {chip}
                {activeChips.has(chip) && <X className="inline h-3.5 w-3.5 mr-1" />}
              </button>
            ))}
            {activeChips.size > 0 && (
              <button
                onClick={() => setActiveChips(new Set())}
                className="text-[13px] font-semibold text-destructive hover:underline px-2 transition-all"
              >
                مسح الفلاتر
              </button>
            )}
          </div>

          <p className="text-[13px] sm:text-sm text-muted-foreground font-medium">
            {hasMore && totalCount > filteredGroupedTests.length
              ? `عرض ${filteredGroupedTests.length} من ${totalCount} اختبار`
              : formatTestsCount(filteredGroupedTests.length)}
          </p>
        </div>

        {/* Tests Grid / List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3'}
        >
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-border bg-card p-4 animate-pulse flex flex-col justify-between h-[240px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="h-5 w-10 rounded bg-muted-foreground/20" />
                    <div className="h-4 w-20 rounded bg-muted-foreground/15" />
                  </div>
                  <div className="h-6 w-3/4 rounded bg-muted-foreground/20 mb-2" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-full rounded bg-muted-foreground/15" />
                    <div className="h-3.5 w-2/3 rounded bg-muted-foreground/15" />
                  </div>
                </div>
                <div>
                  <div className="flex gap-3 border-t border-border/40 pt-3">
                    <div className="h-3.5 w-16 rounded bg-muted-foreground/15" />
                    <div className="h-3.5 w-14 rounded bg-muted-foreground/15" />
                  </div>
                  <div className="mt-3.5 h-9 w-full rounded-xl bg-muted-foreground/20" />
                </div>
              </div>
            ))
          ) : filteredGroupedTests.length === 0 ? (
            <div className="col-span-full text-center py-12 rounded-2xl border border-dashed border-border bg-card/50">
              <p className="text-lg font-heading font-bold text-foreground">لا توجد نتائج مطابقة</p>
              <p className="mt-1.5 text-sm text-foreground/90">
                لا توجد اختبارات تطابق معايير البحث الحالية. جرّب تعديل الكلمات أو مسح الفلاتر.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 h-10 px-4 text-sm font-heading font-semibold rounded-xl"
                onClick={() => {
                  setActiveChips(new Set());
                  setSearchQuery('');
                  setSortBy('default');
                }}
              >
                إعادة ضبط البحث والفلاتر
              </Button>
            </div>
          ) : (
            <>
              <div
                data-tour="test-cards-first-three"
                className={
                  viewMode === 'grid'
                    ? 'col-span-full grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
                    : 'col-span-full space-y-3'
                }
              >
                {filteredGroupedTests
                  .slice(0, 3)
                  .map((group, index) => renderTestCard(group, index))}
              </div>

              {filteredGroupedTests
                .slice(3)
                .map((group, index) => renderTestCard(group, index + 3))}
            </>
          )}
        </motion.div>

        {/* Show More Button */}
        {hasMore && !loading && (
          <div className="flex justify-center pt-6 pb-3">
            <Button
              onClick={handleLoadMore}
              disabled={loadingMore}
              variant="outline"
              className="px-7 h-11 rounded-xl border-primary/35 hover:border-primary text-primary hover:bg-primary/5 font-heading font-bold text-[15px] shadow-sm transition-all duration-200"
            >
              {loadingMore ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span>جاري تحميل المزيد...</span>
                </div>
              ) : (
                <span>أظهر المزيد</span>
              )}
            </Button>
          </div>
        )}

        {/* Tier Comparison Modal + Responsive Right Cart Drawer (Desktop side-by-side, Mobile/Tablet sticky summary footer) */}
        {isModalOpen && selectedTest && (
          <div className="fixed inset-0 z-50 !m-0 flex flex-col lg:flex-row overflow-hidden" dir="rtl">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-foreground/75 backdrop-blur-sm animate-in fade-in-0 duration-200"
              onClick={() => {
                setIsModalOpen(false);
              }}
            />

            {/* 1. Cart Drawer on Desktop (>= lg) */}
            <div className="hidden lg:flex relative z-10 lg:w-[400px] xl:w-[420px] bg-card border-l border-border p-4 flex-col h-full text-right shadow-lg transition-all duration-300 animate-in slide-in-from-right duration-300 shrink-0">
              {renderCartContent()}
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                }}
                className="absolute right-3.5 top-3.5 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </button>
            </div>

            {/* 2. Tier Pricing Modal */}
            <div
              className="relative z-10 flex-1 h-full flex items-center justify-center p-2.5 sm:p-5 overflow-hidden"
              onClick={() => {
                setIsModalOpen(false);
              }}
            >
              <div
                className="relative w-full max-w-3xl bg-card border border-border rounded-2xl max-h-[92vh] flex flex-col overflow-hidden text-right shadow-lg animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                  }}
                  className="absolute left-4 top-4 z-10 rounded-md p-1 opacity-70 ring-offset-background transition-opacity hover:opacity-100 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">Close</span>
                </button>

                <div className="overflow-y-auto p-4 sm:p-6 space-y-3.5 flex-1">
                  <div className="flex flex-col space-y-2 text-right items-start border-b border-border/50 pb-3.5 pl-8">
                    <div className="flex items-center gap-2.5 flex-wrap w-full justify-between">
                      <Badge
                        className={`${certColor(selectedTest.cert)} text-xs font-bold px-2.5 py-0.5`}
                      >
                        {selectedTest.cert}
                      </Badge>
                      <span className="text-[13px] text-foreground/90 font-semibold">
                        اختر فئة الساعات المناسبة لك
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-heading font-bold text-foreground w-full text-right leading-snug">
                      {selectedTest.title}
                    </h2>
                    <p className="text-sm sm:text-[15px] text-foreground/90 font-medium leading-relaxed w-full text-right">
                      {selectedTest.desc}
                    </p>
                  </div>

                  {/* Tier Difference & Bundle Workflow Explanation */}
                  <div className="rounded-xl bg-muted/50 border border-border p-3.5 text-[13px] sm:text-sm text-foreground/90 font-medium space-y-1.5 leading-relaxed">
                    <p>
                      <strong className="text-foreground font-bold">ما الفرق بين الفئات؟</strong>{' '}
                      جميع الفئات (2 / 4 / 6 ساعات) تصدر شهادة معتمدة{' '}
                      <strong className="text-foreground">بنفس المسمى التدريبي تماماً</strong>؛
                      والاختلاف فقط في عدد ساعات CPE المكتوبة على الشهادة وعدد الأسئلة ومدة الاختبار.
                    </p>
                    <p className="text-xs sm:text-[13px] text-muted-foreground">
                      {confirmedBundle
                        ? 'يمكنك إضافة أي اختبار جديد مباشرة إلى باقتك النشطة لرفع الخصم (20% عند 10+ ساعات، 30% عند 20+ ساعة) دون فقدان تقدمك.'
                        : 'أضف اختباراً واحداً أو أكثر إلى سلة الباقة — خصم 20% عند 10+ ساعات و30% عند 20+ ساعة، مع إمكانية إضافة المزيد لاحقاً.'}
                    </p>
                  </div>

                  {/* Exam Rules & Reassurance Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/60 px-2.5 py-2 text-xs font-semibold text-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                      <span>نسبة النجاح 70%</span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/60 px-2.5 py-2 text-xs font-semibold text-foreground">
                      <RotateCcw className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>إعادة محاولة مجانية</span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/60 px-2.5 py-2 text-xs font-semibold text-foreground">
                      <ShieldCheck className="h-3.5 w-3.5 text-secondary shrink-0" />
                      <span>الدفع فقط بعد الاجتياز</span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/60 px-2.5 py-2 text-xs font-semibold text-foreground">
                      <Award className="h-3.5 w-3.5 text-accent shrink-0" />
                      <span>شهادة فورية بالإنجليزية</span>
                    </div>
                  </div>

                  <div className="grid gap-3.5 grid-cols-1 md:grid-cols-3 mt-1.5">
                    {selectedTest.variants.map((v: any) => {
                      const isInCart = cart.some((item) => item.variantId === v.id);
                      const isSmall = v.tierName.toUpperCase() === 'SMALL';
                      const isMedium = v.tierName.toUpperCase() === 'MEDIUM';
                      const isLarge = v.tierName.toUpperCase() === 'LARGE';

                      const tierTitle = v.hours === 2 ? 'ساعتان CPE' : `${v.hours} ساعات CPE`;
                      const tierHint = isSmall
                        ? 'مناسب لإكمال الساعات الناقصة'
                        : isMedium
                          ? 'الأكثر توازناً بين الوقت والساعات'
                          : 'أكبر عدد ساعات CPE في اختبار واحد';
                      let tierColorClass = 'border-border hover:border-primary/30';
                      let bgBadge = 'bg-muted text-muted-foreground';

                      if (isSmall) {
                        tierColorClass = 'border-border hover:border-secondary/40 shadow-sm';
                        bgBadge = 'bg-secondary/15 text-foreground';
                      } else if (isMedium) {
                        tierColorClass =
                          'border-primary/50 shadow-md ring-1 ring-primary/20 hover:border-primary';
                        bgBadge = 'bg-primary text-primary-foreground';
                      } else if (isLarge) {
                        tierColorClass = 'border-border hover:border-accent/50 shadow-sm';
                        bgBadge = 'bg-accent/20 text-accent-foreground';
                      }

                      const isTestInActiveBundle = Boolean(
                        confirmedBundle?.tests.some((bt: any) => bt.variantId === v.id)
                      );
                      const isCompletedInBundle = isTestInActiveBundle && takenTests.includes(v.id);

                      return (
                        <div
                          key={v.id}
                          className={`relative flex flex-col justify-between p-4 rounded-xl border bg-card transition-all duration-300 ${tierColorClass}`}
                        >
                          {isMedium && (
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 text-[11px] font-bold tracking-wider bg-primary text-primary-foreground rounded-full shadow-sm whitespace-nowrap">
                              الأكثر طلباً
                            </span>
                          )}

                          <div className="text-center">
                            <Badge
                              className={`mb-2 text-[13px] font-bold px-3 py-0.5 rounded-full border-0 ${bgBadge}`}
                            >
                              {tierTitle}
                            </Badge>
                            <div className="mt-1 text-2xl font-heading font-black text-primary">
                              {v.price} {CURRENCY_LABEL}
                            </div>
                            <p className="text-[12px] text-muted-foreground font-medium mt-1">
                              {tierHint}
                            </p>

                            <div className="mt-3.5 space-y-2.5 border-t border-b border-border/60 py-3 text-[13px] sm:text-sm text-right">
                              <div className="flex justify-between items-center">
                                <span className="text-foreground/90 font-medium flex items-center gap-1.5">
                                  <Award className="h-4 w-4 text-primary" /> ساعات CPE:
                                </span>
                                <span className="font-bold text-foreground">{v.hours} ساعة</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-foreground/90 font-medium flex items-center gap-1.5">
                                  <FileText className="h-4 w-4 text-secondary" /> عدد الأسئلة:
                                </span>
                                <span className="font-bold text-foreground">
                                  {v.questionCount} سؤال
                                </span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-foreground/90 font-medium flex items-center gap-1.5">
                                  <Clock className="h-4 w-4 text-accent" /> المدة المتاحة:
                                </span>
                                <span className="font-bold text-foreground">{v.duration} دقيقة</span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 space-y-2">
                            {permanentPassed.includes(v.id) ? (
                              <div className="text-center py-2.5 bg-success/15 border border-success/25 rounded-lg text-foreground font-bold text-[13px] font-heading">
                                تم اجتياز هذا الاختبار بنجاح ✓
                              </div>
                            ) : confirmedBundle ? (
                              isTestInActiveBundle ? (
                                isCompletedInBundle ? (
                                  <div className="text-center py-2.5 bg-success/15 border border-success/25 rounded-lg text-foreground font-bold text-[13px] font-heading">
                                    مكتمل ضمن الباقة ✓
                                  </div>
                                ) : (
                                  <Button
                                    asChild
                                    className="w-full gradient-primary border-0 text-primary-foreground hover:opacity-90 h-11 font-bold text-[15px] rounded-lg transition-all shadow-sm flex items-center justify-center font-heading"
                                    onClick={() => setIsModalOpen(false)}
                                  >
                                    <Link to={`/test/${v.id}`}>ابدأ الاختبار الآن</Link>
                                  </Button>
                                )
                              ) : (
                                <Button
                                  type="button"
                                  disabled={addingVariantId === v.id}
                                  className="w-full gradient-primary border-0 text-primary-foreground hover:opacity-90 h-11 font-bold text-[14px] rounded-lg transition-all shadow-sm flex items-center justify-center gap-1.5 font-heading"
                                  onClick={() => handleAddToActiveBundle(v)}
                                >
                                  {addingVariantId === v.id ? (
                                    <div className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <Plus className="h-4 w-4" />
                                  )}
                                  <span>إضافة إلى باقتي النشطة</span>
                                </Button>
                              )
                            ) : (
                              <Button
                                data-tour="modal-add-to-cart-btn"
                                variant={isInCart ? 'destructive' : 'default'}
                                className={cn(
                                  'w-full h-11 font-bold text-[15px] rounded-lg flex items-center justify-center gap-1.5 transition-all font-heading',
                                  isInCart
                                    ? ''
                                    : 'gradient-primary border-0 text-primary-foreground hover:opacity-90 shadow-sm'
                                )}
                                onClick={() => {
                                  if (isInCart) {
                                    removeFromCart(v.id);
                                  } else {
                                    addToCart({
                                      variantId: v.id,
                                      testId: selectedTest.id,
                                      testTitle:
                                        selectedTest.arabicTitle ||
                                        selectedTest.title ||
                                        selectedTest.englishTitle ||
                                        'اختبار التقييم',
                                      arabicTitle: selectedTest.arabicTitle,
                                      englishTitle: selectedTest.englishTitle,
                                      cert: selectedTest.cert,
                                      tierName: v.tierName,
                                      hours: v.hours,
                                      duration: v.duration,
                                      questionCount: v.questionCount,
                                      price: v.price,
                                    });
                                    toast({
                                      title: 'تمت الإضافة إلى سلة الباقة',
                                      description: `${selectedTest.title} (${v.hours} ساعات CPE)`,
                                    });
                                  }
                                }}
                              >
                                {isInCart ? (
                                  <>
                                    <Trash2 className="h-4 w-4" />
                                    إزالة من السلة
                                  </>
                                ) : (
                                  <>
                                    <ShoppingCart className="h-4 w-4" />
                                    أضف إلى سلة الباقة
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile & Tablet Sticky Cart Summary Bar */}
                <div className="lg:hidden border-t border-border bg-muted/40 px-4 py-3 flex items-center justify-between gap-3 shrink-0">
                  <div className="text-right min-w-0">
                    {confirmedBundle ? (
                      <>
                        <p className="text-xs font-bold text-foreground truncate">
                          الباقة النشطة ({confirmedBundle.tests.length} اختبارات •{' '}
                          {confirmedBundle.totalHours} س)
                        </p>
                        <p className="text-xs text-primary font-bold">
                          الإجمالي: {confirmedBundle.discountedPrice} {CURRENCY_LABEL}
                          {confirmedBundle.discountPercentage > 0 &&
                            ` (خصم ${confirmedBundle.discountPercentage}%)`}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-foreground truncate">
                          {cart.length === 0
                            ? 'السلة فارغة'
                            : `السلة: ${cart.length} ${cart.length === 1 ? 'اختبار' : 'اختبارات'} • ${totalCartHours} س`}
                        </p>
                        <p className="text-xs text-primary font-bold">
                          {cart.length === 0
                            ? 'أضف فئة للبدء'
                            : `${discountPercentage > 0 ? discountedCartPrice : totalCartPrice} ${CURRENCY_LABEL}${discountPercentage > 0 ? ` (خصم ${discountPercentage}%)` : ''}`}
                        </p>
                      </>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="gradient-primary border-0 text-primary-foreground font-heading font-bold text-xs h-10 px-4 rounded-xl shrink-0 flex items-center gap-1.5"
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsCartOpen(true);
                    }}
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>{confirmedBundle ? 'عرض الباقة' : 'عرض السلة وتأكيد الباقة'}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Confirm Bundle Modal */}
        <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
          <DialogContent
            className="text-right max-w-md bg-card border border-border p-6 rounded-2xl animate-in fade-in duration-200 z-[100]"
            dir="rtl"
          >
            <DialogHeader className="text-right items-end border-b border-border/40 pb-3">
              <DialogTitle className="text-lg font-heading font-bold text-foreground flex items-center gap-2 justify-end">
                <span>تأكيد حجز باقة الاختبارات</span>
                <AlertTriangle className="h-5 w-5 text-accent animate-bounce" />
              </DialogTitle>
            </DialogHeader>

            <div className="my-4 space-y-4 text-sm sm:text-[15px] text-foreground/90 leading-relaxed">
              <p className="font-semibold text-foreground">
                يرجى العلم بأنه عند تأكيد حجز هذه المجموعة من الاختبارات كباقة واحدة
                {discountPercentage > 0 ? (
                  <>
                    {' '}
                    بسعر مخفض (
                    <span className="text-primary font-bold">
                      {discountedCartPrice} {CURRENCY_LABEL}
                    </span>{' '}
                    بدلاً من{' '}
                    <span className="line-through">
                      {totalCartPrice} {CURRENCY_LABEL}
                    </span>{' '}
                    بخصم{' '}
                    <span className="text-success font-bold">{discountPercentage}%</span>
                    ):
                  </>
                ) : (
                  <>
                    {' '}
                    بسعر (
                    <span className="text-primary font-bold">
                      {totalCartPrice} {CURRENCY_LABEL}
                    </span>
                    ):
                  </>
                )}
              </p>
              <ul className="list-disc list-inside space-y-2.5 text-right pr-2 font-sans">
                <li>
                  <strong className="text-foreground">مرونة الإضافة لاحقاً:</strong> يمكنك إضافة
                  اختبارات جديدة إلى باقتك النشطة في أي وقت لزيادة نسبة الخصم (20% أو 30%) دون
                  فقدان أي تقدم.
                </li>
                <li>
                  <strong className="text-foreground">إزالة الاختبارات غير المكتملة:</strong> يمكنك
                  إزالة أي اختبار لم تبدأه أو لم تجتزه بعد من الباقة طالما بقي اختبار واحد على الأقل.
                </li>
                <li>
                  <strong className="text-foreground">الاستفادة من الخصم:</strong> يجب عليك إكمال
                  جميع اختبارات هذه الباقة قبل الانتقال لخطوة الدفع وإصدار الشهادات.
                </li>
                <li>
                  <strong className="text-destructive font-bold">تنبيه الإلغاء الكامل:</strong> في
                  حال قررت إلغاء الباقة بالكامل، فستفقد التقدم المحرز في الاختبارات التي أكملتها
                  ضمنها.
                </li>
              </ul>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 rounded-xl h-12 text-[15px] font-bold font-heading"
                disabled={isConfirming}
                onClick={() => setIsConfirmModalOpen(false)}
              >
                تراجع وإلغاء
              </Button>
              <Button
                className="flex-1 rounded-xl h-12 text-[15px] font-bold gradient-primary border-0 text-primary-foreground hover:opacity-90 font-heading"
                disabled={isConfirming}
                onClick={handleConfirmBundle}
              >
                {isConfirming ? (
                  <div className="flex items-center gap-2 justify-center">
                    <div className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    <span>جاري التأكيد والانتقال...</span>
                  </div>
                ) : (
                  'نعم، استمرار وتأكيد'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Cancel Bundle Modal */}
        <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
          <DialogContent
            className="text-right max-w-md bg-card border border-border p-6 rounded-2xl animate-in fade-in duration-200"
            dir="rtl"
          >
            <DialogHeader className="text-right items-end border-b border-border/40 pb-3">
              <DialogTitle className="text-lg font-heading font-bold text-destructive flex items-center gap-2 justify-end">
                <span>تأكيد إلغاء حجز الباقة</span>
                <AlertTriangle className="h-5 w-5 text-destructive animate-pulse" />
              </DialogTitle>
            </DialogHeader>

            <div className="my-4 space-y-3 text-sm sm:text-[15px] text-foreground/90 leading-relaxed">
              <p className="font-bold text-foreground text-base">
                هل أنت متأكد من رغبتك في إلغاء الباقة والبدء من جديد؟
              </p>
              <p className="text-destructive font-semibold bg-destructive/5 border border-destructive/10 p-3 rounded-xl font-sans">
                تحذير: سيؤدي هذا الإجراء إلى إلغاء الباقة بالكامل وفقدان كل التقدم المحرز في
                الاختبارات التي أكملتها أو بدأتها ضمن هذه الباقة. سيتعين عليك إعادة تقديم هذه
                الاختبارات مجدداً.
              </p>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 rounded-xl h-12 font-bold font-heading"
                onClick={() => setIsCancelModalOpen(false)}
              >
                تراجع
              </Button>
              <Button
                variant="destructive"
                className="flex-1 rounded-xl h-12 font-bold font-heading"
                onClick={handleCancelBundle}
              >
                نعم، إلغاء وفقدان التقدم
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Completion Modal */}
        <Dialog open={isCompletionModalOpen} onOpenChange={setIsCompletionModalOpen}>
          <DialogContent
            className="text-center max-w-md bg-card border border-border p-8 rounded-2xl animate-in fade-in duration-200"
            dir="rtl"
          >
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success/10 border-2 border-success animate-bounce">
              <CheckCircle2 className="h-10 w-10 text-success" />
            </div>

            <DialogHeader className="text-center items-center pb-3">
              <DialogTitle className="text-2xl font-heading font-bold text-foreground">
                تهانينا! اكتملت جميع اختبارات الباقة
              </DialogTitle>
            </DialogHeader>

            <div className="my-4 space-y-3 text-sm sm:text-[15px] text-foreground/90 leading-relaxed text-center font-sans">
              <p className="font-semibold text-foreground text-base">
                لقد أتممت بنجاح جميع الاختبارات المشمولة في باقتك!
              </p>
              <p>
                الخطوة النهائية هي إتمام الدفع لإصدار واعتماد كافة الشهادات المشمولة وتثبيتها في
                حسابك.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                className="w-full rounded-xl h-12 font-bold gradient-primary border-0 text-primary-foreground hover:opacity-90 font-heading flex items-center justify-center gap-2"
                onClick={() => {
                  setIsCompletionModalOpen(false);
                  navigate('/payment');
                }}
              >
                <CreditCard className="h-5 w-5" /> الانتقال إلى صفحة الدفع وإصدار الشهادات
              </Button>
              {confirmedBundle && confirmedBundle.discountPercentage < 30 && (
                <Button
                  variant="outline"
                  className="w-full rounded-xl h-12 font-bold border-primary/30 text-primary hover:bg-primary/5 font-heading flex items-center justify-center gap-2"
                  onClick={() => setIsCompletionModalOpen(false)}
                >
                  <Plus className="h-4 w-4" /> إضافة اختبارات أخرى لزيادة الخصم
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full rounded-xl h-12 font-bold border-destructive/30 text-destructive hover:bg-destructive/10 font-heading"
                onClick={() => {
                  setIsCompletionModalOpen(false);
                  setIsCancelModalOpen(true);
                }}
              >
                <Trash2 className="ml-1.5 h-4 w-4" /> إلغاء حجز الباقة والبدء من جديد
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Tests;
