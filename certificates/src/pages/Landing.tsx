import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  Cpu,
  CreditCard,
  FileCheck2,
  FileDown,
  Gift,
  Landmark,
  Menu,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { CertificateTemplate } from '@/pages/CertificateView';
import {
  CURRENCY_LABEL,
  DISCOUNT_TIERS,
  FREE_CERTIFICATE_TOPIC,
  TIER_METRICS,
  TierName,
} from '@shared/pricing';

const landingStyles = `
/* Scoped styles for Khutta CPE Landing Page — color blending & layered geometry */

.landing-page {
  scroll-behavior: smooth;
}

.landing-page .landing-mesh-hero {
  background-color: #ffffff;
  background-image:
    radial-gradient(at 10% 15%, rgba(56, 189, 248, 0.24) 0px, transparent 52%),
    radial-gradient(at 88% 12%, rgba(19, 92, 232, 0.14) 0px, transparent 50%),
    radial-gradient(at 78% 82%, rgba(45, 212, 143, 0.18) 0px, transparent 52%),
    radial-gradient(at 22% 85%, rgba(99, 102, 241, 0.12) 0px, transparent 48%);
}

.landing-page .landing-mesh-blue {
  background-color: #0d3b8e;
  background-image: linear-gradient(135deg, #0b2545 0%, #135ce8 52%, #0ea5a4 100%);
}

.landing-page .landing-mesh-subtle {
  background-color: #f8fbff;
  background-image:
    radial-gradient(at 12% 20%, rgba(224, 245, 255, 0.85) 0px, transparent 55%),
    radial-gradient(at 88% 80%, rgba(220, 252, 231, 0.7) 0px, transparent 55%),
    radial-gradient(at 55% 15%, rgba(232, 237, 255, 0.65) 0px, transparent 50%);
}

.landing-page .landing-text-gradient {
  background-image: linear-gradient(270deg, #135ce8 0%, #0ea5a4 55%, #10b981 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.landing-page .landing-dot-grid {
  background-image: radial-gradient(rgba(19, 92, 232, 0.15) 1.25px, transparent 1.25px);
  background-size: 22px 22px;
}

@keyframes landing-float {
  0%,
  100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-7px);
  }
}

.landing-page .landing-float {
  animation: landing-float 5.5s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .landing-page .landing-float {
    animation: none;
  }
}
`;

const navLinks = [
  { href: '#about', label: 'عن المنصة' },
  { href: '#tracks', label: 'التخصصات' },
  { href: '#flows', label: 'خطوات الاستخدام' },
  { href: '#certificate', label: 'الشهادات' },
  { href: '#pricing', label: 'الأسعار والباقات' },
];

const heroStats = [
  {
    value: '+5',
    label: 'مسارات مهنية دولية',
    sub: 'CIA • CMA • CPA • CFE • CISA',
    accent: 'from-blue-600 to-cyan-500',
  },
  {
    value: '70%',
    label: 'نسبة الاجتياز المطلوبة',
    sub: 'مع إعادة محاولة مجانية بلا حدود',
    accent: 'from-teal-500 to-emerald-500',
  },
  {
    value: '30%',
    label: 'خصم باقات تلقائي',
    sub: 'عند تجميع 20 ساعة معتمدة فأكثر',
    accent: 'from-indigo-500 to-amber-500',
  },
];

const tracks = [
  {
    code: 'CIA',
    title: 'المدقق الداخلي المعتمد',
    desc: 'الحوكمة، إدارة المخاطر، وضوابط الرقابة الداخلية وفق المعايير الدولية.',
    icon: ShieldAlert,
    cardBg: 'bg-[#EFF6FF]/90 border-blue-200/80 hover:border-blue-400',
    iconBg: 'bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-blue-600/20',
    ringColor: 'border-blue-400/25',
    codeColor: 'text-blue-700',
    pillBg: 'bg-white/90 text-blue-700 border-blue-200/80',
  },
  {
    code: 'CMA',
    title: 'المحاسب الإداري المعتمد',
    desc: 'التخطيط المالي، تحليل التكاليف، وإدارة الأداء واتخاذ القرارات الاستراتيجية.',
    icon: BarChart3,
    cardBg: 'bg-[#ECFEFF]/90 border-cyan-200/80 hover:border-cyan-400',
    iconBg: 'bg-gradient-to-br from-cyan-500 to-teal-500 text-white shadow-cyan-600/20',
    ringColor: 'border-cyan-400/25',
    codeColor: 'text-cyan-700',
    pillBg: 'bg-white/90 text-cyan-700 border-cyan-200/80',
  },
  {
    code: 'CPA',
    title: 'المحاسب القانوني المعتمد',
    desc: 'معايير المحاسبة المالية، المراجعة الخارجية، والامتثال الضريبي والتنظيمي.',
    icon: Landmark,
    cardBg: 'bg-[#EEF2FF]/90 border-indigo-200/80 hover:border-indigo-400',
    iconBg: 'bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-indigo-600/20',
    ringColor: 'border-indigo-400/25',
    codeColor: 'text-indigo-700',
    pillBg: 'bg-white/90 text-indigo-700 border-indigo-200/80',
  },
  {
    code: 'CFE',
    title: 'فاحص الاحتيال المعتمد',
    desc: 'كشف الاحتيال المالي، التحقيق الجنائي المحاسبي، والوقاية من الجرائم المالية.',
    icon: FileCheck2,
    cardBg: 'bg-[#ECFDF5]/90 border-emerald-200/80 hover:border-emerald-400',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-emerald-600/20',
    ringColor: 'border-emerald-400/25',
    codeColor: 'text-emerald-700',
    pillBg: 'bg-white/90 text-emerald-700 border-emerald-200/80',
  },
  {
    code: 'CISA',
    title: 'مدقق نظم المعلومات المعتمد',
    desc: 'حوكمة تقنية المعلومات، تدقيق الأمن السيبراني، وضمان استمرارية الأعمال.',
    icon: Cpu,
    cardBg: 'bg-[#FFFBEB]/90 border-amber-200/80 hover:border-amber-400',
    iconBg: 'bg-gradient-to-br from-amber-500 to-blue-600 text-white shadow-amber-500/20',
    ringColor: 'border-amber-400/25',
    codeColor: 'text-amber-700',
    pillBg: 'bg-white/90 text-amber-800 border-amber-200/80',
  },
];

const certificateFeatures = [
  {
    title: 'تعديل تواريخ الشهادة قبل التحميل',
    description:
      'من صفحة (شهاداتي)، يمكنك تحديد تاريخ بداية ونهاية الدورة لكل شهادة بما يتوافق مع فترة التقرير المهني الخاصة بك قبل اعتمادها وتحميل ملف الـ PDF.',
    icon: Calendar,
    iconStyle: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-blue-600/20',
    borderAccent: 'border-blue-100 hover:border-blue-300',
    tag: 'مرونة كاملة للتقارير',
    tagStyle: 'bg-blue-50 text-blue-700',
  },
  {
    title: 'التحقق الرسمي عبر رمز QR ورقم مرجعي',
    description:
      'تحمل كل شهادة رقماً مرجعياً فريداً (KH-XXXX-XXXX) ورمز QR يفتح صفحة التحقق الرسمية مباشرة للتأكد الفوري من صحتها ومطابقة بياناتها.',
    icon: QrCode,
    iconStyle: 'bg-gradient-to-br from-cyan-500 to-teal-500 text-white shadow-cyan-500/20',
    borderAccent: 'border-cyan-100 hover:border-cyan-300',
    tag: 'توثيق عام لحظي',
    tagStyle: 'bg-cyan-50 text-cyan-700',
  },
  {
    title: 'تصدير فوري بصيغة PDF عالية الدقة أو ZIP',
    description:
      'حمّل شهاداتك ثنائية اللغة (عربي / إنجليزي) بجودة طباعة عالية A4 بشكل فردي، أو نزّل جميع شهادات باقتك في ملف ZIP مضغوط بضغطة زر.',
    icon: FileDown,
    iconStyle: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/20',
    borderAccent: 'border-emerald-100 hover:border-emerald-300',
    tag: 'جودة طباعة احترافية',
    tagStyle: 'bg-emerald-50 text-emerald-700',
  },
];

interface TierCardConfig {
  tierKey: TierName;
  name: string;
  badge?: string;
  hours: number;
  questions: number;
  duration: number;
  price: number;
  topBarGradient: string;
  badgeClasses: string;
  hoursPillClasses: string;
  priceClasses: string;
  cardRing: string;
}

const testSizes: TierCardConfig[] = [
  {
    tierKey: 'SMALL',
    name: 'اختبار قصير',
    hours: TIER_METRICS.SMALL.hours,
    questions: TIER_METRICS.SMALL.questionCount,
    duration: TIER_METRICS.SMALL.duration,
    price: TIER_METRICS.SMALL.price,
    topBarGradient: 'from-cyan-500 to-emerald-500',
    badgeClasses: '',
    hoursPillClasses: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    priceClasses: 'text-teal-600',
    cardRing: 'border-cyan-100 hover:border-cyan-300',
  },
  {
    tierKey: 'MEDIUM',
    name: 'اختبار متوسط',
    badge: 'الأكثر توازناً',
    hours: TIER_METRICS.MEDIUM.hours,
    questions: TIER_METRICS.MEDIUM.questionCount,
    duration: TIER_METRICS.MEDIUM.duration,
    price: TIER_METRICS.MEDIUM.price,
    topBarGradient: 'from-blue-600 via-teal-500 to-emerald-500',
    badgeClasses: 'bg-gradient-to-l from-blue-600 to-teal-500 text-white',
    hoursPillClasses: 'bg-blue-50 text-blue-800 border-blue-200',
    priceClasses: 'text-blue-700',
    cardRing: 'border-blue-200 ring-2 ring-blue-500/15 hover:border-blue-400',
  },
  {
    tierKey: 'LARGE',
    name: 'اختبار شامل',
    badge: 'أسرع إنجاز للساعات',
    hours: TIER_METRICS.LARGE.hours,
    questions: TIER_METRICS.LARGE.questionCount,
    duration: TIER_METRICS.LARGE.duration,
    price: TIER_METRICS.LARGE.price,
    topBarGradient: 'from-indigo-600 to-blue-600',
    badgeClasses: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    hoursPillClasses: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    priceClasses: 'text-indigo-700',
    cardRing: 'border-indigo-100 hover:border-indigo-300',
  },
];

const Landing = () => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className="landing-page min-h-screen bg-white text-[#0B2545] font-body antialiased selection:bg-blue-600 selection:text-white overflow-x-clip"
      dir="rtl"
    >
      <style>{landingStyles}</style>

      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-blue-100/80 shadow-sm">
        {/* Multi-color blended top accent bar */}
        <div className="h-[2.5px] w-full bg-gradient-to-l from-blue-600 via-teal-500 to-emerald-400" />

        <div className="container mx-auto flex items-center justify-between px-4 sm:px-6 py-2.5">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-blue-100 group-hover:ring-teal-300 transition-all">
              <img
                src="/logo-pic-nobg.png"
                alt="خطى للتدريب والاستشارات"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-heading font-extrabold text-[#0B2545] leading-tight">
                خطى للتدريب والاستشارات
              </span>
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-gradient-to-l from-blue-50 via-cyan-50 to-emerald-50 border border-blue-100/90 px-2 py-0.5 text-[11px] font-heading font-bold text-blue-700 mt-0.5">
                منصة الساعات المعتمدة (CPE)
              </span>
            </div>
          </Link>

          <nav aria-label="التنقل الرئيسي" className="hidden lg:flex items-center gap-7">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-600 hover:text-blue-700 transition-colors relative py-1 after:absolute after:bottom-0 after:right-0 after:h-0.5 after:w-0 after:bg-gradient-to-l after:from-blue-600 after:to-emerald-500 after:transition-all hover:after:w-full"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <Button
                asChild
                className="rounded-full bg-gradient-to-l from-blue-600 via-teal-600 to-emerald-500 hover:brightness-105 text-white font-heading font-bold px-6 shadow-md shadow-blue-600/20 border-0"
              >
                <Link to="/tests">
                  الذهاب للاختبارات
                  <ArrowLeft className="mr-2 h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  asChild
                  className="rounded-full text-[#0B2545] hover:text-blue-700 hover:bg-blue-50/80 font-heading font-semibold px-5"
                >
                  <Link to="/login">تسجيل الدخول</Link>
                </Button>
                <Button
                  asChild
                  className="rounded-full bg-gradient-to-l from-blue-600 via-teal-600 to-emerald-500 hover:brightness-105 text-white font-heading font-bold px-6 shadow-md shadow-blue-600/20 border-0"
                >
                  <Link to="/register">إنشاء حساب مجاني</Link>
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2.5 text-[#0B2545] hover:text-blue-700 rounded-xl hover:bg-blue-50 transition-colors"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden overflow-hidden border-t border-blue-100 bg-white/95 backdrop-blur-lg"
            >
              <div className="container mx-auto px-5 py-4 space-y-2">
                {navLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50/70 transition-colors"
                  >
                    {item.label}
                  </a>
                ))}

                <div className="pt-3 mt-2 border-t border-blue-100 flex flex-col gap-2.5">
                  {user ? (
                    <Button
                      asChild
                      className="w-full rounded-full bg-gradient-to-l from-blue-600 via-teal-600 to-emerald-500 text-white font-heading font-bold"
                    >
                      <Link to="/tests" onClick={() => setMobileMenuOpen(false)}>
                        الذهاب للاختبارات
                      </Link>
                    </Button>
                  ) : (
                    <>
                      <Button
                        asChild
                        className="w-full rounded-full bg-gradient-to-l from-blue-600 via-teal-600 to-emerald-500 text-white font-heading font-bold"
                      >
                        <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                          إنشاء حساب مجاني
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="w-full rounded-full border-blue-200 bg-white text-[#0B2545] hover:bg-blue-50"
                      >
                        <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                          تسجيل الدخول
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Hero Section */}
        <section
          id="about"
          className="landing-mesh-hero relative overflow-hidden border-b border-blue-100/70 py-8 md:py-11"
        >
          {/* Overlapping decorative rings & orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full border-[18px] border-[#2DD48F]/35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-1/4 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 right-8 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl"
          />

          <div className="container mx-auto px-4 sm:px-6 max-w-7xl relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-center">
              {/* Right Column (RTL primary copy) */}
              <div className="lg:col-span-6 space-y-4 text-center lg:text-right">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-teal-200/90 bg-white/90 px-4 py-2 text-xs sm:text-sm font-heading font-bold text-[#0B2545] shadow-sm backdrop-blur-sm">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-sm">
                    <Gift className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    هدية الترحيب: شهادة مجانية (ساعتان CPE) في «{FREE_CERTIFICATE_TOPIC.arabicTitle}» ({FREE_CERTIFICATE_TOPIC.cert}) لكل مستخدم جديد
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[2.45rem] font-heading font-black text-[#0B2545] leading-[1.24]">
                  ساعات تعليمك المهني المستمر{' '}
                  <span className="landing-text-gradient">أصبحت أسهل من أي وقت مضى!</span>
                </h1>

                <p className="text-lg sm:text-xl font-heading font-extrabold text-blue-700 leading-snug max-w-2xl mx-auto lg:mx-0">
                  اختبر معرفتك، واجتز الاختبار، واحصل على شهادة ساعات CPE.
                </p>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  منصة{' '}
                  <strong className="text-[#0B2545] font-bold">خطى للتدريب والاستشارات</strong>{' '}
                  تمنح المحاسبين والمراجعين والمدققين المهنيين طريقة مرنة وسريعة لاكتساب ساعات
                  التعليم المهني المستمر من خلال اختبارات إلكترونية قصيرة ومتخصصة.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-0.5">
                  <Button
                    size="lg"
                    asChild
                    className="w-full sm:w-auto rounded-full bg-gradient-to-l from-blue-600 via-teal-600 to-emerald-500 hover:brightness-105 text-white shadow-lg shadow-blue-600/25 px-8 py-5 text-base font-heading font-bold transition-all border-0"
                  >
                    <Link to={user ? '/tests' : '/register'}>
                      ابدأ الآن مجاناً
                      <ArrowLeft className="mr-2 h-5 w-5" />
                    </Link>
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="w-full sm:w-auto rounded-full border-blue-200 bg-white/95 text-[#0B2545] hover:bg-sky-50 hover:border-blue-300 px-8 py-5 text-base font-heading font-bold shadow-sm transition-all"
                  >
                    <a href="#pricing">الأسعار والباقات</a>
                  </Button>
                </div>

                {/* 3 KPI Strip */}
                <div className="pt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-blue-100/90">
                  {heroStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl bg-white/80 backdrop-blur-sm border border-blue-100/80 p-2.5 shadow-sm text-center lg:text-right"
                    >
                      <div
                        className={`text-2xl sm:text-3xl font-heading font-black bg-gradient-to-l ${stat.accent} bg-clip-text text-transparent`}
                      >
                        {stat.value}
                      </div>
                      <div className="text-sm font-heading font-bold text-[#0B2545] mt-0.5">
                        {stat.label}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{stat.sub}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Left Column (Overlapping Colors Bento Composition) */}
              <div className="lg:col-span-6 relative flex items-center justify-center py-1 lg:py-2">
                <div className="relative w-full max-w-[520px] mx-auto">
                  {/* Dot grid backdrop */}
                  <div
                    aria-hidden="true"
                    className="landing-dot-grid pointer-events-none absolute -inset-6 rounded-3xl opacity-70"
                  />

                  {/* Layered geometric overlapping color discs & rings */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 -right-4 sm:-right-8 h-56 w-56 sm:h-72 sm:w-72 rounded-full bg-gradient-to-br from-[#135CE8] via-[#1D4ED8] to-[#0B2545] shadow-xl shadow-blue-700/25"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-8 -left-4 sm:-left-8 h-52 w-52 sm:h-64 sm:w-64 rounded-full border-[16px] border-[#2DD48F]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -left-6 -translate-y-1/2 h-28 w-28 rounded-full bg-cyan-400/30 blur-xl"
                  />

                  {/* Elevated Certificate & Assessment Card */}
                  <div className="relative z-10 rounded-3xl bg-white/95 backdrop-blur-md border border-blue-100 shadow-2xl shadow-blue-950/15 p-4 sm:p-5 space-y-3.5">
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 p-1.5 ring-1 ring-blue-100">
                          <img
                            src="/logo-pic-nobg.png"
                            alt="شعار خطى"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div>
                          <div className="text-sm font-heading font-extrabold text-[#0B2545]">
                            شهادة إتمام معتمدة
                          </div>
                          <div className="text-xs text-slate-500">خطى للتدريب والاستشارات</div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-heading font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        معتمدة • CPE
                      </span>
                    </div>

                    {/* Inner Color-Blended Course Highlight */}
                    <div className="rounded-2xl landing-mesh-blue p-4 sm:p-5 text-white relative overflow-hidden">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-8 -bottom-10 h-32 w-32 rounded-full border-[12px] border-[#2DD48F]/50"
                      />
                      <div className="relative z-10 flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-heading font-bold text-cyan-100">
                            <Sparkles className="h-3 w-3 text-amber-300" />
                            مسار CIA • التدقيق الداخلي
                          </span>
                          <h2 className="text-base sm:text-lg font-heading font-extrabold leading-snug pt-1">
                            معايير التدقيق الداخلي وإدارة المخاطر
                          </h2>
                          <p className="text-xs text-blue-100/90 font-montserrat tracking-wide">
                            Internal Audit Standards &amp; Risk Governance
                          </p>
                        </div>
                        <div className="shrink-0 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 px-3 py-2 text-center">
                          <div className="text-xl font-heading font-black text-[#6EE7B7]">6.0</div>
                          <div className="text-[10px] font-heading font-bold text-white">
                            ساعات CPE
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress & Score Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-heading font-bold text-[#0B2545]">
                          نتيجة اجتياز الاختبار
                        </span>
                        <span className="font-heading font-extrabold text-teal-600">
                          90% (النجاح من 70%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full w-[90%] rounded-full bg-gradient-to-l from-blue-600 via-teal-500 to-emerald-400" />
                      </div>
                    </div>

                    {/* Serial & Mini QR */}
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      <div className="space-y-0.5">
                        <div className="text-[11px] text-slate-400">الرقم المرجعي للشهادة</div>
                        <div className="text-xs sm:text-sm font-mono font-bold text-[#0B2545] tracking-wider">
                          KH-8492-A7C1
                        </div>
                        <div className="text-[11px] font-medium text-blue-600">
                          جاهزة للتحميل الفوري بصيغة PDF
                        </div>
                      </div>

                      {/* Decorative crisp SVG QR pattern */}
                      <div
                        aria-hidden="true"
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-50 border border-blue-100 p-1.5"
                      >
                        <svg viewBox="0 0 36 36" className="h-full w-full text-[#0B2545]">
                          <rect x="2" y="2" width="10" height="10" rx="1.5" fill="currentColor" />
                          <rect x="4" y="4" width="6" height="6" rx="0.8" fill="white" />
                          <rect x="5.5" y="5.5" width="3" height="3" fill="#135CE8" />
                          <rect x="24" y="2" width="10" height="10" rx="1.5" fill="currentColor" />
                          <rect x="26" y="4" width="6" height="6" rx="0.8" fill="white" />
                          <rect x="27.5" y="5.5" width="3" height="3" fill="#10B981" />
                          <rect x="2" y="24" width="10" height="10" rx="1.5" fill="currentColor" />
                          <rect x="4" y="26" width="6" height="6" rx="0.8" fill="white" />
                          <rect x="5.5" y="27.5" width="3" height="3" fill="#135CE8" />
                          <rect x="15" y="4" width="3" height="3" fill="currentColor" />
                          <rect x="19" y="8" width="3" height="3" fill="#0EA5A4" />
                          <rect x="15" y="15" width="6" height="6" rx="1" fill="#135CE8" />
                          <rect x="24" y="16" width="4" height="4" fill="currentColor" />
                          <rect x="30" y="20" width="4" height="4" fill="#10B981" />
                          <rect x="16" y="25" width="4" height="4" fill="currentColor" />
                          <rect x="23" y="24" width="5" height="5" fill="#0EA5A4" />
                          <rect x="29" y="29" width="5" height="5" fill="currentColor" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Floating Pastel Pills */}
                  <div className="hidden sm:flex landing-float absolute -top-5 left-2 z-20 items-center gap-2 rounded-2xl bg-cyan-50/95 border border-cyan-200 px-3.5 py-2 shadow-lg shadow-cyan-900/10 backdrop-blur-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500 text-white">
                      <QrCode className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-heading font-bold text-[#0B2545]">
                      تحقق فوري عبر QR
                    </span>
                  </div>

                  <div className="hidden md:flex landing-float absolute top-1/2 -left-10 z-20 items-center gap-2 rounded-2xl bg-amber-50/95 border border-amber-200 px-3.5 py-2 shadow-lg shadow-amber-900/10 backdrop-blur-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-heading font-bold text-[#0B2545]">
                      تخصيص التواريخ قبل التحميل
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tracks Section */}
        <section
          id="tracks"
          className="py-8 md:py-10 bg-white border-b border-blue-100/70 relative overflow-hidden"
        >
          <div className="container mx-auto px-4 sm:px-6 max-w-7xl space-y-6">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <span className="inline-flex items-center rounded-full border border-blue-200 bg-gradient-to-l from-blue-50 via-cyan-50 to-emerald-50 px-4 py-1 text-xs font-heading font-bold text-blue-700">
                التخصصات والشهادات المدعومة
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black text-[#0B2545]">
                مسارات معتمدة لأبرز{' '}
                <span className="landing-text-gradient">الشهادات المهنية الدولية</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                اختبارات متخصصة مصممة لتغطية مجالات التعليم المهني المستمر المطلوبة لتجديد شهاداتك
                الدولية بثلاثة أحجام مرنة لكل دورة.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {tracks.map((track) => {
                const Icon = track.icon;
                return (
                  <div
                    key={track.code}
                    className={`group relative overflow-hidden rounded-3xl border p-4 flex flex-col justify-between gap-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${track.cardBg}`}
                  >
                    {/* Overlapping decorative ring */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full border-[12px] transition-transform duration-300 group-hover:scale-110 ${track.ringColor}`}
                    />

                    <div className="relative z-10 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-md ${track.iconBg}`}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <span
                          className={`text-lg font-montserrat font-extrabold tracking-wider ${track.codeColor}`}
                        >
                          {track.code}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-base font-heading font-extrabold text-[#0B2545]">
                          {track.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {track.desc}
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 pt-1">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-heading font-bold shadow-sm ${track.pillBg}`}
                      >
                        2 • 4 • 6 ساعات CPE
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section
          id="flows"
          className="landing-mesh-subtle py-8 md:py-10 border-b border-blue-100/80 relative overflow-hidden"
        >
          {/* Background overlapping arcs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-10 h-56 w-56 rounded-full border-[16px] border-cyan-300/25"
          />

          <div className="container mx-auto px-4 sm:px-6 max-w-7xl space-y-6 relative z-10">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <span className="inline-flex items-center rounded-full border border-teal-200 bg-white/90 px-4 py-1 text-xs font-heading font-bold text-teal-700 shadow-sm">
                نظام الباقات الموحد
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black text-[#0B2545]">
                ثلاث خطوات مرنة{' '}
                <span className="landing-text-gradient">من اختيار الاختبار حتى الشهادة</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                ابدأ باختبار واحد أو كوّن باقة متكاملة واحصل على خصم تلقائي يصل إلى 30% مع إمكانية
                إضافة اختبارات جديدة لباقتك في أي وقت.
              </p>
            </div>

            {/* 3-Column High-Contrast Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {/* Step 01 - Crisp White with Royal Blue Overlapping Accent */}
              <div className="group relative overflow-hidden rounded-3xl bg-white border border-blue-100 p-5 sm:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -left-12 h-36 w-36 rounded-full border-[14px] border-blue-500/15 group-hover:scale-110 transition-transform duration-300"
                />

                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-l from-blue-600 to-cyan-500 px-4 py-1.5 text-sm font-heading font-extrabold text-white shadow-sm">
                      الخطوة 01
                    </span>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 border border-blue-100 text-blue-600">
                      <ShoppingCart className="h-6 w-6" />
                    </div>
                  </div>

                  <h3 className="text-xl font-heading font-extrabold text-[#0B2545]">
                    اختر اختباراً واحداً أو كوّن باقة
                  </h3>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    أضف اختباراً واحداً أو عدة اختبارات (2 أو 4 أو 6 ساعات) إلى سلة الباقة، لتحصل
                    على خصم تلقائي 20% (من 10 إلى 19 ساعة) أو خصم 30% (لـ 20 ساعة فأكثر) — مع مرونة
                    إضافة اختبارات أخرى لاحقاً دون فقدان تقدمك.
                  </p>
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-heading font-bold text-blue-700">
                  <span>تثبيت مرن للباقة</span>
                  <span className="rounded-full bg-blue-50 px-3 py-1">2 • 4 • 6 ساعات</span>
                </div>
              </div>

              {/* Step 02 - Featured Vibrant Royal Blue Bento Card + Overlapping Mint Ring */}
              <div className="group relative overflow-hidden rounded-3xl landing-mesh-blue p-5 sm:p-6 text-white shadow-xl shadow-blue-900/20 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full border-[18px] border-[#2DD48F]/70 group-hover:scale-105 transition-transform duration-300"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-cyan-400/20 blur-xl"
                />

                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center rounded-2xl bg-[#2DD48F] px-4 py-1.5 text-sm font-heading font-extrabold text-[#0B2545] shadow-sm">
                      الخطوة 02
                    </span>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 text-[#6EE7B7]">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                  </div>

                  <h3 className="text-xl font-heading font-extrabold text-white">
                    أكمل اختبارات باقتك مجاناً
                  </h3>

                  <p className="text-sm sm:text-base text-blue-50/90 leading-relaxed">
                    تُثبّت الباقة في حسابك، وتقوم بحل واجتياز كل اختبار داخلها بنسبة نجاح 70% مع حفظ
                    تلقائي للمسودة وإعادة محاولة مجانية غير محدودة وبسرعتك الخاصة دون أي ضغط.
                  </p>
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs font-heading font-bold text-[#A7F3D0]">
                  <span>تقديم مجاني 100%</span>
                  <span className="rounded-full bg-white/15 border border-white/20 px-3 py-1 text-white">
                    إعادة غير محدودة
                  </span>
                </div>
              </div>

              {/* Step 03 - Crisp White with Mint/Emerald Overlapping Accent */}
              <div className="group relative overflow-hidden rounded-3xl bg-white border border-emerald-100 p-5 sm:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -left-12 h-36 w-36 rounded-full border-[14px] border-emerald-500/20 group-hover:scale-110 transition-transform duration-300"
                />

                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-l from-teal-500 to-emerald-500 px-4 py-1.5 text-sm font-heading font-extrabold text-white shadow-sm">
                      الخطوة 03
                    </span>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600">
                      <CreditCard className="h-6 w-6" />
                    </div>
                  </div>

                  <h3 className="text-xl font-heading font-extrabold text-[#0B2545]">
                    ادفع مرة واحدة واستلم كل الشهادات
                  </h3>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    بعد اجتياز جميع اختبارات الباقة، تدفع المبلغ الإجمالي المخفّض في خطوة واحدة آمنة،
                    لتصدر جميع شهاداتك المعتمدة وتُضاف ساعاتها فوراً إلى رصيدك.
                  </p>
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-heading font-bold text-emerald-700">
                  <span>إصدار فوري للشهادات</span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1">PDF + ZIP</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Certificate Showcase Section */}
        <section
          id="certificate"
          className="py-8 md:py-10 bg-white border-b border-blue-100/70 relative overflow-hidden"
        >
          <div className="container mx-auto px-4 sm:px-6 max-w-7xl space-y-6">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-gradient-to-l from-emerald-50 via-cyan-50 to-blue-50 px-4 py-1 text-xs font-heading font-bold text-emerald-700">
                شهادات موثقة رقمياً
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black text-[#0B2545]">
                بعد الدفع:{' '}
                <span className="landing-text-gradient">إدارة الشهادة والتحقق الفوري</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                تصميم رسمي مزدوج اللغة ومجهّز بالكامل لجهات الاعتماد المهنية، مع خصائص تخصيص
                التواريخ والتحقق العام عبر رمز QR.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Real CertificateTemplate Preview with Sample Data */}
              <div className="lg:col-span-6 relative rounded-3xl landing-mesh-blue p-4 sm:p-5 flex flex-col items-center justify-center gap-3 overflow-hidden shadow-xl shadow-blue-950/15">
                {/* Overlapping rings */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full border-[14px] border-[#2DD48F]/55"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-14 -left-14 h-48 w-48 rounded-full border-[14px] border-cyan-300/35"
                />

                <div
                  dir="ltr"
                  className="relative z-10 w-full rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/25"
                >
                  <CertificateTemplate
                    id="landing-sample-certificate"
                    studentName="Ahmed Hassan"
                    englishTitle="Internal Audit Standards & Enterprise Risk Governance"
                    startDate="2026-03-01"
                    endDate="2026-03-05"
                    issueDate="2026-03-07"
                    certificateNumber="KH-94F2-C81B"
                    hours="6"
                    animate={false}
                  />
                </div>

                <span className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 px-3.5 py-1 text-[11px] font-heading font-bold text-blue-50">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  نموذج توضيحي للشهادة الرسمية المعتمدة (بيانات افتراضية)
                </span>
              </div>

              {/* 3 Feature Cards */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-3">
                {certificateFeatures.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className={`rounded-3xl border bg-white p-4 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col sm:flex-row items-start gap-3.5 ${feat.borderAccent}`}
                    >
                      <div
                        className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl p-3.5 shadow-md ${feat.iconStyle}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-lg font-heading font-extrabold text-[#0B2545]">
                            {feat.title}
                          </h3>
                          <span
                            className={`rounded-full px-3 py-0.5 text-[11px] font-heading font-bold ${feat.tagStyle}`}
                          >
                            {feat.tag}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section
          id="pricing"
          className="landing-mesh-subtle py-8 md:py-10 border-b border-blue-100/80 relative overflow-hidden"
        >
          <div className="container mx-auto px-4 sm:px-6 max-w-7xl space-y-6 relative z-10">
            {/* Heading */}
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <span className="inline-flex items-center rounded-full border border-blue-200 bg-white/90 px-4 py-1 text-xs font-heading font-bold text-blue-700 shadow-sm">
                الأسعار وأحجام الاختبارات
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black text-[#0B2545]">
                أسعار واضحة مع{' '}
                <span className="landing-text-gradient">خصومات باقات تلقائية</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                تتوفر جميع الدورات بثلاثة أحجام معتمدة. قدّم الاختبار مجاناً، واحصل على خصم فوري يصل
                إلى 30% عند تجميع ساعاتك في باقة واحدة.
              </p>
            </div>

            {/* 3 Standardized Tier Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {testSizes.map((tier) => (
                <div
                  key={tier.tierKey}
                  className={`relative overflow-hidden rounded-3xl border bg-white p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between ${tier.cardRing}`}
                >
                  {/* Top Color Bar */}
                  <div
                    className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-l ${tier.topBarGradient}`}
                  />

                  <div className="space-y-3.5 pt-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h3 className="text-xl font-heading font-extrabold text-[#0B2545]">
                          {tier.name}
                        </h3>
                        {tier.badge && (
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-heading font-bold ${tier.badgeClasses}`}
                          >
                            {tier.badge}
                          </span>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-3 py-1 text-xs font-heading font-extrabold ${tier.hoursPillClasses}`}
                      >
                        {tier.hours} ساعات معتمدة
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className={`text-4xl font-heading font-black ${tier.priceClasses}`}>
                        {tier.price}
                      </span>
                      <span className="text-base font-heading font-bold text-slate-500">
                        {CURRENCY_LABEL} / للاختبار
                      </span>
                    </div>

                    <ul className="space-y-2 pt-3 border-t border-slate-100 text-sm text-slate-600">
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                        <span>
                          عدد الأسئلة:{' '}
                          <strong className="text-[#0B2545]">{tier.questions}</strong> سؤالاً
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                        <span>
                          المدة التقريبية:{' '}
                          <strong className="text-[#0B2545]">{tier.duration}</strong> دقيقة
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                        <span>الدفع بعد اجتياز الاختبار فقط</span>
                      </li>
                      {tier.hours === 2 && (
                        <li className="flex items-center gap-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200/80 px-3 py-2 text-emerald-800 font-heading font-bold text-xs">
                          <Gift className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>أول شهادة ساعتين مجاناً من مكتبة الشهادات</span>
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            {/* Compact Automatic Bundle Discounts Bar */}
            <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-l from-blue-50/90 via-cyan-50/80 to-emerald-50/90 px-5 py-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-sm">
              <div className="text-center md:text-right space-y-0.5">
                <h3 className="text-base font-heading font-extrabold text-[#0B2545]">
                  خصومات الحزم التلقائية
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  عند تجميع عدة اختبارات في باقة واحدة، يُطبّق الخصم تلقائياً حسب إجمالي الساعات:
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {DISCOUNT_TIERS.map((d) => (
                  <span
                    key={d.minHours}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-4 py-2 text-xs sm:text-sm font-heading font-extrabold text-[#0B2545] shadow-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    {d.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white relative">
        {/* Pre-Footer Conversion Banner */}
        <div className="container mx-auto px-4 sm:px-6 max-w-7xl pt-8 pb-8">
          <div className="relative overflow-hidden rounded-[2rem] landing-mesh-blue px-6 py-7 sm:px-10 sm:py-8 text-white shadow-2xl shadow-blue-950/20">
            {/* Overlapping Vibrant Mint & Cyan Rings */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -left-16 h-56 w-56 rounded-full border-[18px] border-[#2DD48F]/65"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 right-12 h-48 w-48 rounded-full border-[16px] border-cyan-300/30"
            />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-5 text-center lg:text-right">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 px-3.5 py-1 text-xs font-heading font-bold text-[#A7F3D0]">
                  <Gift className="h-3.5 w-3.5 text-amber-300" />
                  <span>هدية الحساب الجديد</span>
                </div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black leading-snug">
                  ابدأ اليوم واحصل على أول ساعتين معتمدتين مجاناً
                </h2>
                <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
                  أنشئ حسابك في ثوانٍ، ابدأ اختبار شهادتك المجانية أو كوّن باقة اختباراتك بخصم يصل إلى
                  30% وادفع فقط بعد اجتياز الاختبار.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3.5 w-full lg:w-auto shrink-0">
                <Button
                  size="lg"
                  asChild
                  className="w-full sm:w-auto rounded-full bg-[#2DD48F] hover:bg-[#22c57e] text-[#0B2545] font-heading font-black px-8 py-5 text-base shadow-lg border-0"
                >
                  <Link to={user ? '/tests' : '/register'}>
                    {user ? 'الانتقال للاختبارات' : 'أنشئ حسابك مجاناً'}
                    <ArrowLeft className="mr-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="w-full sm:w-auto rounded-full border-white/35 bg-white/10 text-white hover:bg-white/20 hover:text-white px-7 py-5 text-base font-heading font-bold backdrop-blur-sm"
                >
                  <Link to="/contact">تواصل معنا</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Footer Bar */}
        <div className="border-t border-blue-100 bg-slate-50/60">
          <div className="container mx-auto px-4 sm:px-6 max-w-7xl py-7">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Brand */}
              <div className="md:col-span-5 space-y-3">
                <Link to="/" className="inline-flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-blue-100">
                    <img
                      src="/logo-pic-nobg.png"
                      alt="خطى للتدريب والاستشارات"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="text-lg font-heading font-extrabold text-[#0B2545]">
                      خطى للتدريب والاستشارات
                    </div>
                    <div className="text-xs font-heading font-semibold text-blue-700">
                      منصة الساعات المعتمدة للتعليم المهني المستمر (CPE)
                    </div>
                  </div>
                </Link>
                <p className="text-sm text-slate-600 leading-relaxed max-w-md">
                  نساعد المحاسبين والمدققين وخبراء الحوكمة على استيفاء ساعاتهم المعتمدة عبر
                  اختبارات مباشرة وشهادات ثنائية اللغة موثقة برمز QR.
                </p>
              </div>

              {/* Page Sections */}
              <div className="md:col-span-4 space-y-3">
                <h3 className="text-sm font-heading font-extrabold text-[#0B2545]">أقسام المنصة</h3>
                <ul className="grid grid-cols-2 gap-2.5 text-sm text-slate-600">
                  <li>
                    <a href="#about" className="hover:text-blue-700 transition-colors">
                      عن المنصة
                    </a>
                  </li>
                  <li>
                    <a href="#tracks" className="hover:text-blue-700 transition-colors">
                      التخصصات المعتمدة
                    </a>
                  </li>
                  <li>
                    <a href="#flows" className="hover:text-blue-700 transition-colors">
                      خطوات الاستخدام
                    </a>
                  </li>
                  <li>
                    <a href="#certificate" className="hover:text-blue-700 transition-colors">
                      توثيق الشهادات
                    </a>
                  </li>
                  <li>
                    <a href="#pricing" className="hover:text-blue-700 transition-colors">
                      الأسعار والباقات
                    </a>
                  </li>
                </ul>
              </div>

              {/* Account & Support */}
              <div className="md:col-span-3 space-y-3">
                <h3 className="text-sm font-heading font-extrabold text-[#0B2545]">
                  الحساب والدعم
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  {user ? (
                    <li>
                      <Link to="/tests" className="hover:text-blue-700 transition-colors">
                        الذهاب للاختبارات
                      </Link>
                    </li>
                  ) : (
                    <>
                      <li>
                        <Link to="/register" className="hover:text-blue-700 transition-colors">
                          إنشاء حساب جديد
                        </Link>
                      </li>
                      <li>
                        <Link to="/login" className="hover:text-blue-700 transition-colors">
                          تسجيل الدخول
                        </Link>
                      </li>
                    </>
                  )}
                  <li>
                    <Link to="/policy" className="hover:text-blue-700 transition-colors">
                      السياسات والخصوصية
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-blue-700 transition-colors">
                      تواصل معنا
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <p>© {new Date().getFullYear()} خطى للتدريب والاستشارات. جميع الحقوق محفوظة.</p>
              <p className="font-heading font-semibold text-blue-700">
                CIA • CMA • CPA • CFE • CISA — CPE Credits
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
