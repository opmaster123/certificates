import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, MapPin, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';

const Contact = () => {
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
        <div className="space-y-3 border-b border-emerald-100 pb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-slate-900">
            تواصل معنا
          </h1>
          <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl">
            نسعد بتواصلكم معنا للرد على كافة استفساراتكم وملاحظاتكم وتقديم الدعم اللازم.
          </p>
        </div>

        {/* Contact Details Grid */}
        <div className="grid gap-5 md:grid-cols-3">
          {/* Email */}
          <div className="rounded-2xl border border-emerald-100 bg-white p-6 space-y-3 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <Mail className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-heading font-bold text-slate-900">البريد الإلكتروني</h2>
              <a
                href="mailto:omar.ahmed@ejust.edu.eg"
                dir="ltr"
                className="inline-block text-sm font-medium text-emerald-700 hover:text-emerald-800 hover:underline break-all"
              >
                omar.ahmed@ejust.edu.eg
              </a>
            </div>
          </div>

          {/* Phone */}
          <div className="rounded-2xl border border-emerald-100 bg-white p-6 space-y-3 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <Phone className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-heading font-bold text-slate-900">رقم الهاتف</h2>
              <a
                href="tel:+201287816094"
                dir="ltr"
                className="inline-block text-sm font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                +20 1287816094
              </a>
            </div>
          </div>

          {/* Address */}
          <div className="rounded-2xl border border-emerald-100 bg-white p-6 space-y-3 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-heading font-bold text-slate-900">العنوان</h2>
              <p className="text-sm font-medium text-slate-700">الجيزة، مصر</p>
              <p className="text-xs text-slate-500">Giza, Egypt</p>
            </div>
          </div>
        </div>

        {/* WhatsApp Support, Inquiries & Complaints Card */}
        <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <MessageCircle className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg md:text-xl font-heading font-bold text-slate-900">
                الشكاوى والاستفسارات والدعم المباشر عبر واتساب
              </h2>
              <p className="text-sm md:text-base text-slate-700 leading-relaxed max-w-2xl">
                لأي استفسارات أو أسئلة أو شكاوى أو ملاحظات تتعلق بالاختبارات أو الشهادات أو عمليات
                الدفع، يُرجى التواصل معنا مباشرة عبر تطبيق واتساب على الرقم{' '}
                <span dir="ltr" className="inline-block font-semibold text-emerald-950">
                  +20 1287816094
                </span>
                ، وسيتولى فريقنا الرد عليكم ومساعدتكم في أقرب وقت ممكن.
              </p>
            </div>
          </div>

          <Button
            asChild
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold rounded-xl px-6 h-11 shrink-0 shadow-sm w-full md:w-auto gap-2"
          >
            <a
              href="https://wa.me/201287816094"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" />
              <span>التواصل عبر واتساب</span>
            </a>
          </Button>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="bg-white border-t border-emerald-100 py-8">
        <div className="container mx-auto max-w-4xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>خطى للتدريب والاستشارات — تواصل معنا</span>
          <span>
            © {new Date().getFullYear()} خطى للتدريب والاستشارات. جميع الحقوق محفوظة.
          </span>
        </div>
      </footer>
    </div>
  );
};

export default Contact;
