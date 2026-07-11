import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';

const Policy = () => {
  const { user } = useAuth();
  const backPath = user ? '/tests' : '/';
  const backLabel = user ? 'العودة للاختبارات' : 'العودة للرئيسية';

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-emerald-500 selection:text-white flex flex-col"
      dir="rtl"
    >
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-40 border-b border-emerald-100/80 bg-white/90 backdrop-blur-md">
        <div className="container mx-auto max-w-4xl flex items-center justify-between px-6 py-4">
          <Link to={backPath} className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm border border-emerald-100">
              <img
                src="/logo-pic-nobg.png"
                alt="خطى للتدريب والاستشارات"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="text-lg font-heading font-bold text-emerald-950">
              خطى للتدريب والاستشارات
            </span>
          </Link>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 hover:border-emerald-300 font-heading font-semibold gap-1.5 rounded-xl"
          >
            <Link to={backPath}>
              <ArrowRight className="h-4 w-4" />
              <span>{backLabel}</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto max-w-4xl px-6 py-12 md:py-16 space-y-10">
        {/* Page Header */}
        <div className="space-y-4 border-b border-emerald-100 pb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-slate-900">
            السياسات العامة والخصوصية
          </h1>
          <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl">
            توضح هذه الصفحة سياسة الاسترداد وسياسة الخصوصية الخاصة باستخدام منصة{' '}
            <strong className="text-emerald-900">خطى للتدريب والاستشارات</strong> وإصدار شهادات
            التعليم المهني المستمر (CPE).
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="#refund"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-heading font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors shadow-xs"
            >
              <RefreshCcw className="h-4 w-4 text-emerald-600" />
              <span>سياسة الاسترداد</span>
            </a>
            <a
              href="#privacy"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-heading font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors shadow-xs"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>سياسة الخصوصية</span>
            </a>
          </div>
        </div>

        {/* Section 1: Refund Policy */}
        <section
          id="refund"
          className="rounded-2xl border border-emerald-100 bg-white p-6 md:p-8 space-y-5 shadow-xs scroll-mt-24"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <RefreshCcw className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-heading font-bold text-slate-900">
                أولاً: سياسة الاسترداد (Refund Policy)
              </h2>
              <p className="text-xs md:text-sm text-slate-500">
                الأحكام المنظمة للمدفوعات والشهادات الصادرة عبر المنصة
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm md:text-base text-slate-700 leading-relaxed">
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4 md:p-5">
              <h3 className="font-heading font-bold text-slate-900 mb-2">
                عدم قابلية استرداد رسوم الشهادات المكتسبة (نهائية الدفع)
              </h3>
              <p>
                جميع المدفوعات التي تتم مقابل إصدار الشهادات المعتمدة في المنصة هي مدفوعات{' '}
                <strong className="text-slate-900">نهائية وغير قابلة للاسترداد أو الاسترجاع</strong>
                . فبمجرد إتمام الدفع وإصدار الشهادات، تظل الشهادات المكتسبة محفوظة ومثبتة بشكل دائم
                ومستمر داخل حسابك مدى الحياة، ويمكنك الوصول إليها في أي وقت، واستعراضها، وتحديد
                تواريخها المعتمدة، وتحميلها بصيغة PDF واستخدامها بالصورة التي تناسب احتياجاتك
                المهنية دون أي قيود زمنية. ونظراً لبقاء الشهادات المكتسبة بشكل دائم في الحساب
                وطبيعتها الرقمية الفورية، فإنه لا يُسمح بطلب استرداد المبالغ المدفوعة بعد إصدارها.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-heading font-bold text-slate-900">
                التقييم المجاني قبل اتخاذ قرار الدفع
              </h3>
              <p>
                تتيح لك المنصة استعراض الاختبارات وتقديمها بالكامل مجاناً دون أي رسوم مسبقة، ولا
                تُطلب منك عملية الدفع إلا بعد اجتياز الاختبار بنجاح ورغبتك في إصدار الشهادة وتثبيتها
                في حسابك.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-heading font-bold text-slate-900">الإلغاء قبل إتمام الدفع</h3>
              <p>
                يمكن للمستخدم إلغاء الاختبار الفردي غير المدفوع أو إلغاء حجز باقة الاختبارات في أي
                وقت قبل إتمام عملية الدفع دون تحمّل أي التزامات مالية.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Privacy Policy */}
        <section
          id="privacy"
          className="rounded-2xl border border-emerald-100 bg-white p-6 md:p-8 space-y-5 shadow-xs scroll-mt-24"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-heading font-bold text-slate-900">
                ثانياً: سياسة الخصوصية (Privacy Policy)
              </h2>
              <p className="text-xs md:text-sm text-slate-500">
                كيف نجمع بياناتك ونحميها ونستخدمها داخل المنصة
              </p>
            </div>
          </div>

          <div className="space-y-5 text-sm md:text-base text-slate-700 leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="font-heading font-bold text-slate-900">
                ١. البيانات التي نقوم بجمعها
              </h3>
              <ul className="list-disc list-inside space-y-1.5 pr-1 text-slate-600">
                <li>
                  <strong className="text-slate-800">بيانات الحساب الأساسية:</strong> الاسم الأول
                  واسم العائلة (بالأحرف الإنجليزية لطباعتها رسمياً على الشهادات)، البريد الإلكتروني،
                  وكلمة المرور بصيغة مشفّرة.
                </li>
                <li>
                  <strong className="text-slate-800">البيانات المهنية الاختيارية:</strong> المسمى
                  الوظيفي، جهة العمل، سنوات الخبرة، رقم الهاتف، تاريخ الميلاد، والصورة الشخصية متى
                  ما اخترت إضافتها في ملفك.
                </li>
                <li>
                  <strong className="text-slate-800">سجل التقييمات والشهادات:</strong> الاختبارات
                  المجتازة، ساعات التعليم المهني المستمر (CPE)، أرقام الشهادات، وتواريخ الإتمام
                  والإصدار المعتمدة.
                </li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-heading font-bold text-slate-900">٢. كيفية استخدام البيانات</h3>
              <p className="text-slate-600">
                نستخدم بياناتك فقط لتشغيل حسابك، وتمكينك من أداء الاختبارات، وإصدار وحفظ شهاداتك
                بشكل دائم، واحتساب ساعات الـ CPE الخاصة بك، وتقديم الدعم الفني وتحسين جودة الخدمة.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-heading font-bold text-slate-900">
                ٣. أمان عمليات الدفع الإلكتروني
              </h3>
              <p className="text-slate-600">
                تتم جميع عمليات الدفع الإلكتروني عبر بوابة دفع آمنة ومشفّرة (Paymob)، ولا تقوم
                المنصة بتخزين أرقام البطاقات البنكية أو رموز التحقق (CVV) على خوادمها في أي وقت.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-heading font-bold text-slate-900">
                ٤. التحقق العام من الشهادات (QR Code)
              </h3>
              <p className="text-slate-600">
                تحمل كل شهادة صادرة رقماً مرجعياً فريداً ورمز تحقق (QR Code). عند مسح الرمز أو فتح
                رابط التحقق العام للشهادة، تُعرض بيانات التحقق الأساسية فقط (الاسم على الشهادة،
                عنوان الدورة، نوع الاعتماد، عدد الساعات، التواريخ المعتمدة، ورقم الشهادة) لتمكين
                أصحاب العمل والجهات المعنية من التأكد من موثوقيتها.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-heading font-bold text-slate-900">
                ٥. حماية البيانات وعدم مشاركتها
              </h3>
              <p className="text-slate-600">
                نلتزم بحماية بيانات المستخدمين عبر إجراءات تقنية وتنظيمية مناسبة، ولا نقوم ببيع
                بياناتك الشخصية أو تأجيرها أو مشاركتها مع أي أطراف ثالثة لأغراض تسويقية أو إعلانية.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-heading font-bold text-slate-900">٦. حقوقك وتحديثات السياسة</h3>
              <p className="text-slate-600">
                يمكنك مراجعة وتحديث بيانات ملفك الشخصي في أي وقت من صفحة الملف الشخصي.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="bg-white border-t border-emerald-100 py-8">
        <div className="container mx-auto max-w-4xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>خطى للتدريب والاستشارات — السياسات العامة والخصوصية</span>
          <span>© {new Date().getFullYear()} خطى للتدريب والاستشارات. جميع الحقوق محفوظة.</span>
        </div>
      </footer>
    </div>
  );
};

export default Policy;
