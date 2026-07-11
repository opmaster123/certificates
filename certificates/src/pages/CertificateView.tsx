import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { downloadCertificatePdf } from "@/lib/certificate-pdf";
import { toast } from "sonner";
import { certificatesService } from "@/services/certificates";
import { Certificate } from "@shared/dtos-and-types/certificate";

export type CertificateTemplateProps = Partial<Certificate> & {
  animate?: boolean;
};

const CERT_BASE_WIDTH = 1122;
const CERT_BASE_HEIGHT = 794;

const ENGLISH_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getOrdinalSuffix(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

function formatEnglishDate(dateStr?: string | null): string {
  if (!dateStr) return "";

  let year: number;
  let monthIndex: number;
  let day: number;

  const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
  if (parts.length === 3) {
    year = parseInt(parts[0], 10);
    monthIndex = parseInt(parts[1], 10) - 1;
    day = parseInt(parts[2].split("T")[0], 10);
  } else {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    year = d.getFullYear();
    monthIndex = d.getMonth();
    day = d.getDate();
  }

  const month = ENGLISH_MONTHS[monthIndex];
  if (!month || isNaN(day) || isNaN(year)) return dateStr;

  return `${month} ${day}${getOrdinalSuffix(day)}, ${year}`;
}

export function CertificateTemplate({
  id = "certificate-container",
  studentName = "",
  courseTitle,
  englishTitle,
  startDate,
  endDate,
  issueDate,
  certificateNumber,
  hours,
  animate = true,
}: CertificateTemplateProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(Math.min(width / CERT_BASE_WIDTH, 1));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const titleText = `"${englishTitle || courseTitle || ""}"`;
  const displayHours = hours || "4";
  const formattedStartDate = formatEnglishDate(startDate);
  const formattedEndDate = formatEnglishDate(endDate);

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://localhost:5173";
  const certificateUrl = `${origin}/certificate/${encodeURIComponent(certificateNumber || "")}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&color=173457&bgcolor=ffffff&data=${encodeURIComponent(certificateUrl)}`;

  return (
    <motion.div
      ref={wrapperRef}
      dir="ltr"
      initial={animate ? { rotateY: 8, rotateX: 4, scale: 0.98, opacity: 0 } : false}
      animate={animate ? { rotateY: 0, rotateX: 0, scale: 1, opacity: 1 } : { opacity: 1 }}
      transition={animate ? { type: "spring", stiffness: 100 } : { duration: 0 }}
      className="w-full max-w-[1122px] aspect-[1122/794] relative overflow-hidden mx-auto shadow-2xl"
    >
      <div
        style={{
          width: `${CERT_BASE_WIDTH}px`,
          height: `${CERT_BASE_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <div
          id={id}
          dir="ltr"
          className="w-[1122px] h-[794px] certificate-canvas-bg relative overflow-hidden select-none text-left font-montserrat"
        >
          {/* Security Guilloche Watermark Pattern */}
          <div className="absolute inset-0 opacity-[0.045] pointer-events-none certificate-guilloche" />

          {/* Multi-layered Architectural Triple Borders */}
          <div className="absolute inset-[22px] border-[1.5px] border-certificate-navy/30 pointer-events-none" />
          <div className="absolute inset-[32px] border-[3px] border-certificate-navy/60 pointer-events-none" />
          <div className="absolute inset-[42px] border border-certificate-blue-accent pointer-events-none" />

          {/* Top Corner L-Brackets */}
          <div className="absolute top-[48px] left-[48px] w-[44px] h-[44px] border-t-[2.5px] border-l-[2.5px] border-certificate-navy pointer-events-none" />
          <div className="absolute top-[48px] right-[48px] w-[44px] h-[44px] border-t-[2.5px] border-r-[2.5px] border-certificate-navy pointer-events-none" />

          {/* Bottom-Left Corner Circle (Touching Left Vertical & Bottom Horizontal Borders Exactly) */}
          <div className="absolute bottom-[42px] left-[42px] w-[340px] h-[205px] rounded-tr-[100%] certificate-semicircle border-t-[2.5px] border-r-[2.5px] border-b border-l border-certificate-blue-accent z-10 flex flex-col items-center justify-center text-center pl-4 pr-12 pt-8 pb-4">
            <div className="absolute bottom-0 left-0 top-[9px] right-[9px] rounded-tr-[100%] border-t border-r border-certificate-cream/30 pointer-events-none" />
            <div className="relative z-10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-certificate-cream/75">
                Date of Issue
              </p>
              <p className="text-[15px] font-bold text-certificate-cream font-mono mt-0.5">
                {issueDate || "-"}
              </p>
            </div>
            <div className="relative z-10 w-28 h-[1px] bg-certificate-cream/25 my-2.5" />
            <div className="relative z-10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-certificate-cream/75">
                Training Period
              </p>
              <p className="text-[13.5px] font-semibold text-certificate-cream font-mono mt-0.5">
                {startDate && endDate ? `${startDate} - ${endDate}` : "-"}
              </p>
            </div>
          </div>

          {/* Bottom-Right Corner Circle (Touching Right Vertical & Bottom Horizontal Borders Exactly) */}
          <div className="absolute bottom-[42px] right-[42px] w-[340px] h-[205px] rounded-tl-[100%] certificate-semicircle border-t-[2.5px] border-l-[2.5px] border-b border-r border-certificate-blue-accent z-10 flex flex-col items-center justify-center text-center pr-4 pl-12 pt-8 pb-4">
            <div className="absolute bottom-0 right-0 top-[9px] left-[9px] rounded-tl-[100%] border-t border-l border-certificate-cream/30 pointer-events-none" />
            <div className="relative z-10 space-y-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-certificate-cream/75">
                Certificate Number
              </p>
              <div className="w-28 h-[1px] bg-certificate-cream/25 mx-auto" />
              <p className="text-[18px] font-bold text-certificate-cream font-mono tracking-widest">
                {certificateNumber || "-"}
              </p>
            </div>
          </div>

          {/* Inner Content Safe Area */}
          <div className="relative z-10 h-full flex flex-col justify-between px-16 pt-16 pb-[54px]">
            {/* 1. TOP BILINGUAL HEADER */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 pt-1">
              {/* English Brand Lockup */}
              <div className="flex items-center justify-start gap-3.5 whitespace-nowrap">
                <span className="font-playfair font-bold text-[32px] tracking-tight text-certificate-navy leading-none">
                  Khutta
                </span>
                <span className="h-8 w-[1.5px] bg-certificate-blue-accent/40" />
                <span className="text-[15px] font-semibold text-certificate-ink-soft tracking-wide">
                  For Training &amp; Consulting
                </span>
              </div>

              {/* Center Brand Logo */}
              <div className="flex items-center justify-center px-2">
                <img
                  src="/logo-pic-nobg.png"
                  alt="Khutta Logo"
                  className="h-16 w-auto object-contain"
                />
              </div>

              {/* Arabic Brand Lockup */}
              <div className="flex items-center justify-start gap-3.5 whitespace-nowrap" dir="rtl">
                <span className="font-cairo font-extrabold text-[32px] text-certificate-navy leading-none">
                  خطى
                </span>
                <span className="h-8 w-[1.5px] bg-certificate-blue-accent/40" />
                <span className="font-cairo font-bold text-[15px] text-certificate-ink-soft">
                  للتدريب والاستشارات
                </span>
              </div>
            </div>

            {/* 2. CENTER MAIN CREDENTIAL BODY */}
            <div className="text-center my-auto px-8 pb-3">
              <h1 className="font-cinzel font-bold text-[36px] tracking-[0.14em] text-certificate-navy uppercase mb-3">
                CERTIFICATE OF COMPLETION
              </h1>

              <p className="font-playfair italic text-[18px] text-certificate-ink-muted mb-3">
                This certificate is proudly awarded to
              </p>

              <div className="inline-block min-w-[440px] max-w-[900px] pb-2.5 mb-4 border-b-2 border-certificate-blue-accent/50">
                <h2
                  className={`${
                    studentName.length > 36
                      ? "text-[30px]"
                      : studentName.length > 28
                        ? "text-[36px]"
                        : "text-[42px]"
                  } font-bold text-certificate-navy tracking-wide leading-tight`}
                >
                  {studentName}
                </h2>
              </div>

              <p className="text-[17px] text-certificate-ink-soft mb-2">
                in recognition of their efforts in completing the training program
              </p>

              <h3 className="text-[22px] font-bold text-certificate-blue-title mb-3 leading-snug">
                {titleText}
              </h3>

              <p className="text-[16.5px] text-certificate-ink-soft max-w-[760px] mx-auto leading-relaxed">
                {formattedStartDate && formattedEndDate ? (
                  <>
                    spanning from {formattedStartDate} to {formattedEndDate}, with a total training
                    duration of {displayHours} hours.
                  </>
                ) : (
                  <>with a total training duration of {displayHours} hours.</>
                )}
              </p>

              {/* Prominent CPE Credit Emblem */}
              <div className="mt-4 inline-flex items-center gap-4 px-7 py-2 rounded-full border-[1.5px] border-certificate-navy/35 bg-certificate-navy/[0.04]">
                <span className="font-cinzel font-black text-[30px] tracking-[0.22em] text-certificate-navy leading-none">
                  CPE
                </span>
                <span className="h-7 w-[1.5px] bg-certificate-blue-accent/60" />
                <div className="text-left leading-tight">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-certificate-blue-title">
                    Continuing Professional Education
                  </span>
                  <span className="block text-[13px] font-extrabold text-certificate-navy tracking-wide mt-0.5">
                    {displayHours} Accredited Hours
                  </span>
                </div>
              </div>
            </div>

            {/* 3. BOTTOM CENTER QR VERIFICATION */}
            <div className="flex flex-col items-center justify-center">
              <div className="p-2 bg-card border-2 border-certificate-navy/40 rounded shadow-sm">
                <img
                  src={qrCodeUrl}
                  alt="QR Code Verification"
                  crossOrigin="anonymous"
                  className="w-[96px] h-[96px] block"
                />
              </div>
              <span className="text-[9.5px] uppercase tracking-[0.15em] text-certificate-navy/80 mt-1.5 font-semibold">
                Scan to Verify Authenticity
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function CertificateView() {
  const { identifier } = useParams<{ identifier: string }>();
  const navigate = useNavigate();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const loadedCertCodeRef = useRef<{ id?: string; code?: string } | null>(null);

  useEffect(() => {
    if (!identifier) {
      toast.error("لم يتم العثور على رمز الشهادة.");
      navigate(-1);
      return;
    }

    if (
      loadedCertCodeRef.current &&
      (loadedCertCodeRef.current.id === identifier ||
        loadedCertCodeRef.current.code === identifier)
    ) {
      return;
    }

    setLoading(true);
    certificatesService.getCertificateByIdentifier(identifier).then((data) => {
      setLoading(false);
      if (!data) {
        navigate(-1);
        return;
      }
      setCertificate(data);
      const targetCode = data.formattedCertificateNumber || data.certificateNumber;
      loadedCertCodeRef.current = {
        id: data.id,
        code: targetCode,
      };
      if (targetCode && identifier !== targetCode) {
        navigate(`/certificate/${targetCode}`, { replace: true });
      }
    });
  }, [identifier, navigate]);

  const handleDownloadPDF = async () => {
    const element = document.getElementById("certificate-container");
    if (!element) {
      toast.error("لم يتم العثور على قالب الشهادة.");
      return;
    }

    setIsGenerating(true);
    toast.info("جاري توليد ملف الـ PDF...");

    try {
      const exportName =
        certificate?.formattedCertificateNumber ||
        certificate?.certificateNumber ||
        identifier ||
        "print";
      await downloadCertificatePdf(element, `cpe-certificate-${exportName}.pdf`);
      toast.success("تم تحميل الشهادة بنجاح!");
    } catch {
      toast.error("فشل في توليد ملف الـ PDF. يرجى المحاولة لاحقاً.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading || !certificate) {
    return (
      <div className="min-h-screen bg-sidebar flex flex-col items-center justify-center text-sidebar-foreground space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
        <span className="text-sidebar-foreground/80 font-sans">جاري تحميل الشهادة...</span>
      </div>
    );
  }

  // Guard: User cannot access/view certificate UI if startDate, endDate or issueDate is null
  if (!certificate.startDate || !certificate.endDate || !certificate.issueDate) {
    return (
      <div
        className="min-h-screen bg-sidebar flex flex-col items-center justify-center p-4 text-center"
        dir="rtl"
      >
        <div className="w-full max-w-md bg-sidebar-accent border border-accent/30 rounded-2xl p-8 space-y-6 shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent border border-accent/20">
            <Loader2 className="h-8 w-8 text-accent" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-heading font-bold text-sidebar-foreground">
              التواريخ غير محددة بعد
            </h2>
            <p className="text-sm text-sidebar-foreground/80 leading-relaxed font-sans">
              لا يمكن استعراض أو تحميل هذه الشهادة قبل تحديد تاريخ البدء وتاريخ الانتهاء للبرنامج
              التدريبي. يرجى التوجه إلى مكتبة الشهادات وتحديد التواريخ.
            </p>
          </div>
          <Button
            onClick={() => navigate("/certificates")}
            className="w-full gradient-primary border-0 text-primary-foreground font-heading font-bold py-6 rounded-xl"
          >
            الذهاب إلى مكتبة الشهادات لتحديد التواريخ
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sidebar flex flex-col items-center justify-center p-4 md:p-8 space-y-6">
      {/* Action Header */}
      <div className="w-full max-w-5xl flex justify-between items-center text-sidebar-foreground">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sidebar-foreground/75 hover:text-sidebar-foreground transition-colors bg-transparent border-0 cursor-pointer"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
          <span>رجوع</span>
        </button>
        <Button
          onClick={handleDownloadPDF}
          disabled={isGenerating}
          variant="outline"
          className="border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:bg-sidebar-accent/80 hover:text-sidebar-foreground gap-2 transition-all"
        >
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
          ) : (
            <Download className="h-4 w-4 text-accent" />
          )}
          <span>{isGenerating ? "جاري التجهيز..." : "تحميل الشهادة PDF"}</span>
        </Button>
      </div>

      {/* Centered Certificate Preview */}
      <div className="w-full max-w-5xl">
        <CertificateTemplate
          studentName={certificate.studentName}
          certType={certificate.certType}
          courseTitle={certificate.courseTitle}
          englishTitle={certificate.englishTitle}
          arabicTitle={certificate.arabicTitle}
          startDate={certificate.startDate}
          endDate={certificate.endDate}
          issueDate={certificate.issueDate}
          certificateNumber={
            certificate.formattedCertificateNumber ||
            certificate.certificateNumber ||
            certificate.id
          }
          hours={certificate.hours}
        />
      </div>
    </div>
  );
}
