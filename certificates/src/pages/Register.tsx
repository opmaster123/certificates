import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Check,
  Mail,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { authService } from "@/services/auth";

const stepLabels = ["الحساب", "الاسم الرباعي", "التفاصيل المهنية", "تأكيد البريد"];

const Register = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [secondName, setSecondName] = useState("");
  const [thirdName, setThirdName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [employer, setEmployer] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const { login } = useAuth();

  const ENGLISH_NAME_REGEX = /^[A-Za-z\s'-]+$/;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const buildPayload = (otpCode?: string) => ({
    email: email.trim(),
    password,
    firstName: firstName.trim(),
    secondName: secondName.trim(),
    thirdName: thirdName.trim(),
    lastName: lastName.trim(),
    jobTitle: jobTitle.trim() || undefined,
    company: employer.trim() || undefined,
    experienceYears: experienceYears ? Number(experienceYears) : undefined,
    ...(otpCode ? { otp: otpCode } : {}),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0) {
      if (!email.trim() || !password || !confirmPassword) {
        toast.error("يرجى ملء جميع الحقول المطلوبة");
        return;
      }
      if (password.length < 6) {
        toast.error("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("كلمتا المرور غير متطابقتين");
        return;
      }
      setStep(1);
      return;
    }

    if (step === 1) {
      if (
        !firstName.trim() ||
        !secondName.trim() ||
        !thirdName.trim() ||
        !lastName.trim()
      ) {
        toast.error("يرجى إدخال الاسم الرباعي بالكامل");
        return;
      }
      if (!ENGLISH_NAME_REGEX.test(firstName.trim())) {
        toast.error("الاسم الأول يجب أن يكون بالأحرف الإنجليزية فقط");
        return;
      }
      if (!ENGLISH_NAME_REGEX.test(secondName.trim())) {
        toast.error("الاسم الثاني يجب أن يكون بالأحرف الإنجليزية فقط");
        return;
      }
      if (!ENGLISH_NAME_REGEX.test(thirdName.trim())) {
        toast.error("الاسم الثالث يجب أن يكون بالأحرف الإنجليزية فقط");
        return;
      }
      if (!ENGLISH_NAME_REGEX.test(lastName.trim())) {
        toast.error("الاسم الرابع (العائلة) يجب أن يكون بالأحرف الإنجليزية فقط");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      setLoading(true);
      const res = await authService.register(buildPayload());
      setLoading(false);

      if (res?.requiresVerification) {
        setOtp("");
        setResendCooldown(60);
        setStep(3);
        toast.success("تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني");
        return;
      }

      if (res?.success) {
        const user = await authService.getMe();
        if (user) {
          login(user);
          toast.success("تم إنشاء حسابك بنجاح! مرحباً بك");
          navigate("/tests", { replace: true });
        }
      }
      return;
    }

    // Step 3: Verify 6-digit OTP
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error("يرجى إدخال رمز التحقق المكون من 6 أرقام");
      return;
    }

    setLoading(true);
    const res = await authService.register(buildPayload(otp.trim()));
    if (res?.success) {
      const user = await authService.getMe();
      if (user) {
        login(user);
        toast.success("تم تأكيد بريدك الإلكتروني وإنشاء حسابك بنجاح! مرحباً بك");
        navigate("/tests", { replace: true });
      }
    }
    setLoading(false);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending || loading) return;
    setResending(true);
    const res = await authService.register(buildPayload());
    setResending(false);
    if (res?.requiresVerification) {
      setOtp("");
      setResendCooldown(60);
      toast.success("تم إعادة إرسال رمز التحقق إلى بريدك الإلكتروني");
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Branding Side */}
      <div className="hidden lg:flex lg:w-1/2 gradient-hero items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 right-20 h-72 w-72 rounded-full bg-accent blur-[100px]" />
          <div className="absolute bottom-40 left-10 h-96 w-96 rounded-full bg-secondary blur-[120px]" />
        </div>
        <div className="relative text-center max-w-md">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-2xl bg-white p-3 shadow-xl">
            <img
              src="/logo-pic-nobg.png"
              alt="خطى للتدريب والاستشارات"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="mb-4">
            <span className="text-lg font-heading font-bold text-sidebar-foreground">
              خطى للتدريب والاستشارات
            </span>
          </div>
          <h1 className="text-4xl font-heading font-bold text-primary-foreground">
            انضم إلينا اليوم
          </h1>
          <p className="mt-4 text-lg text-primary-foreground/70">
            سجل الآن وابدأ في كسب ساعات التعليم المهني المستمر بسرعة وكفاءة
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-4 py-2 text-sm font-heading font-semibold text-primary-foreground">
            <span>هدية ترحيبية: شهادة معتمدة (ساعتان CPE) مجاناً فور إنشاء حسابك</span>
          </div>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden flex items-center gap-3 justify-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm border border-border">
              <img
                src="/logo-pic-nobg.png"
                alt="خطى للتدريب والاستشارات"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="text-lg font-heading font-bold text-foreground">
              خطى للتدريب والاستشارات
            </span>
          </div>

          <h2 className="text-2xl font-heading font-bold text-foreground">
            إنشاء حساب جديد
          </h2>
          <p className="mt-2 text-muted-foreground">
            {step === 0
              ? "أدخل بريدك الإلكتروني وكلمة المرور"
              : step === 1
                ? "أدخل اسمك الرباعي بالإنجليزية كما سيظهر على شهاداتك"
                : step === 2
                  ? "تفاصيل مهنية إضافية (اختياري)"
                  : "أدخل رمز التحقق المرسل إلى بريدك الإلكتروني"}
          </p>

          {/* Step Indicator */}
          <div className="mt-6 flex items-center justify-between">
            {stepLabels.map((label, i) => (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className="flex flex-col items-center gap-1 flex-1">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all ${
                      i < step
                        ? "bg-success text-success-foreground"
                        : i === step
                          ? "gradient-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {i < step ? <Check className="h-4 w-4" /> : i + 1}
                  </div>
                  <span
                    className={`text-xs whitespace-nowrap ${i === step ? "text-foreground font-semibold" : "text-muted-foreground"}`}
                  >
                    {label}
                  </span>
                </div>
                {i < stepLabels.length - 1 && (
                  <div
                    className={`h-0.5 w-full mt-[-18px] ${i < step ? "bg-success" : "bg-border"}`}
                  />
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6">
            <AnimatePresence mode="wait">
              {step === 0 && (
                <motion.div
                  key="step0"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">البريد الإلكتروني</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="example@email.com"
                      className="text-left"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">كلمة المرور</Label>
                    <div className="relative">
                      <Input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="pl-10 text-left"
                        dir="ltr"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">تأكيد كلمة المرور</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="••••••••"
                      className="text-left"
                      dir="ltr"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                    {confirmPassword && confirmPassword !== password && (
                      <p className="text-xs text-destructive">
                        كلمتا المرور غير متطابقتين
                      </p>
                    )}
                  </div>
                </motion.div>
              )}

              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="first-name">الاسم الأول *</Label>
                      <Input
                        id="first-name"
                        placeholder="First Name (مثال: Ahmed)"
                        dir="ltr"
                        className="text-left"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="second-name">الاسم الثاني *</Label>
                      <Input
                        id="second-name"
                        placeholder="Second Name (مثال: Mohamed)"
                        dir="ltr"
                        className="text-left"
                        value={secondName}
                        onChange={(e) => setSecondName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="third-name">الاسم الثالث *</Label>
                      <Input
                        id="third-name"
                        placeholder="Third Name (مثال: Ibrahim)"
                        dir="ltr"
                        className="text-left"
                        value={thirdName}
                        onChange={(e) => setThirdName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="last-name">الاسم الرابع (العائلة) *</Label>
                      <Input
                        id="last-name"
                        placeholder="Last Name (مثال: Ali)"
                        dir="ltr"
                        className="text-left"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    يجب إدخال الاسم الرباعي بالأحرف الإنجليزية كما سيظهر في الشهادات المعتمدة.
                  </p>
                  {[firstName, secondName, thirdName, lastName].some((n) => n.trim()) && (
                    <div className="rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-center space-y-1">
                      <p className="text-[11px] text-muted-foreground">
                        الاسم كما سيظهر على الشهادة:
                      </p>
                      <p className="text-sm font-bold text-foreground break-words" dir="ltr">
                        {[firstName, secondName, thirdName, lastName]
                          .map((n) => n.trim())
                          .filter(Boolean)
                          .join(" ")}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                    هذه الخطوة اختيارية — يمكنك تخطيها مباشرة أو تعديلها لاحقاً من الملف الشخصي.
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="job-title">المسمى الوظيفي (اختياري)</Label>
                    <Input
                      id="job-title"
                      placeholder="مثال: مدقق داخلي أول"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="employer">جهة العمل / الشركة (اختياري)</Label>
                    <Input
                      id="employer"
                      placeholder="اسم الشركة أو المنظمة"
                      value={employer}
                      onChange={(e) => setEmployer(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="exp-years">إجمالي سنوات الخبرة (اختياري)</Label>
                    <Input
                      id="exp-years"
                      type="number"
                      min="0"
                      max="60"
                      placeholder="مثال: 5"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                    />
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center space-y-1.5">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Mail className="h-5 w-5" />
                    </div>
                    <p className="text-sm text-foreground font-medium">
                      تم إرسال رمز التحقق المكون من 6 أرقام إلى:
                    </p>
                    <p
                      className="text-sm font-bold text-primary break-all"
                      dir="ltr"
                    >
                      {email.trim()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      الرمز صالح لمدة 10 دقائق
                    </p>
                  </div>

                  <div className="space-y-2 flex flex-col items-center">
                    <Label htmlFor="otp-input" className="self-start">
                      رمز التحقق (6 أرقام)
                    </Label>
                    <div dir="ltr" className="pt-1">
                      <InputOTP
                        id="otp-input"
                        maxLength={6}
                        value={otp}
                        onChange={(val) => setOtp(val.replace(/\D/g, ""))}
                      >
                        <InputOTPGroup>
                          <InputOTPSlot index={0} className="h-12 w-11 text-lg font-bold" />
                          <InputOTPSlot index={1} className="h-12 w-11 text-lg font-bold" />
                          <InputOTPSlot index={2} className="h-12 w-11 text-lg font-bold" />
                          <InputOTPSlot index={3} className="h-12 w-11 text-lg font-bold" />
                          <InputOTPSlot index={4} className="h-12 w-11 text-lg font-bold" />
                          <InputOTPSlot index={5} className="h-12 w-11 text-lg font-bold" />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </div>

                  <div className="flex items-center justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0 || resending || loading}
                      className="text-xs text-primary hover:bg-primary/10 gap-1.5"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
                      />
                      {resendCooldown > 0
                        ? `إعادة إرسال الرمز بعد ${resendCooldown} ثانية`
                        : resending
                          ? "جاري إعادة الإرسال..."
                          : "إعادة إرسال الرمز"}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation */}
            <div className="mt-6 flex gap-3">
              {step > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(step - 1)}
                  className="flex-1"
                  disabled={loading}
                >
                  <ChevronRight className="ml-1 h-4 w-4" /> السابق
                </Button>
              )}
              <Button
                type="submit"
                className="flex-1 gradient-primary border-0 text-primary-foreground hover:opacity-90 py-5"
                disabled={loading || (step === 3 && otp.length < 6)}
              >
                {step === 0 || step === 1 ? (
                  <>
                    التالي <ChevronLeft className="mr-1 h-4 w-4" />
                  </>
                ) : step === 2 ? (
                  loading ? (
                    "جاري إرسال رمز التحقق..."
                  ) : (
                    <>
                      {!jobTitle.trim() && !employer.trim() && !experienceYears
                        ? "تخطي وإرسال رمز التحقق"
                        : "إرسال رمز التحقق"}{" "}
                      <ChevronLeft className="mr-1 h-4 w-4" />
                    </>
                  )
                ) : loading ? (
                  "جاري التحقق وإنشاء الحساب..."
                ) : (
                  "تأكيد وإنشاء الحساب"
                )}
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            لديك حساب بالفعل؟
            <Link
              to="/login"
              className="font-semibold text-primary hover:underline"
            >
              تسجيل الدخول
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
