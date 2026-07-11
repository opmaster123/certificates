import { driver, Driver, DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';

export interface TourOptions {
  onComplete?: () => void;
  onExit?: () => void;
}

let activeDriver: Driver | null = null;

const cleanupTourDom = (): void => {
  try {
    if (activeDriver) {
      activeDriver.destroy();
      activeDriver = null;
    }
    document.body.classList.remove(
      'driver-active',
      'driver-fade',
      'driver-simple',
      'driver-no-scroll'
    );
    const popover = document.querySelector('.driver-popover');
    if (popover) popover.remove();
    const overlay = document.querySelector('.driver-overlay');
    if (overlay) overlay.remove();
  } catch {
    // ignore
  }
};

// ============================================================================
// Driver Instance Factory
// ============================================================================

export const createTour = (steps: DriveStep[], options?: TourOptions): Driver => {
  if (activeDriver) {
    try {
      activeDriver.destroy();
    } catch {
      // ignore
    }
  }

  const inst = driver({
    animate: true,
    overlayColor: '#0f172a',
    overlayOpacity: 0.65,
    smoothScroll: true,
    allowClose: true,
    stagePadding: 6,
    stageRadius: 12,
    popoverClass: 'khutta-driver-popover',
    showProgress: true,
    progressText: '{{current}} من {{total}}',
    nextBtnText: 'التالي ←',
    prevBtnText: '→ السابق',
    doneBtnText: 'إنهاء الجولة ✓',
    closeBtnLabel: 'إغلاق',
    steps,
    onDoneClick: (_element, _step, opts) => {
      try {
        opts.driver.destroy();
      } catch {
        // ignore
      }
      cleanupTourDom();
      options?.onComplete?.();
    },
    onCloseClick: (_element, _step, opts) => {
      try {
        opts.driver.destroy();
      } catch {
        // ignore
      }
      cleanupTourDom();
      options?.onExit?.();
    },
    onDestroyed: () => {
      activeDriver = null;
      cleanupTourDom();
    },
  });

  activeDriver = inst;
  return inst;
};

// ============================================================================
// Single-Page Tests Tour Steps
// ============================================================================

const testsTourSteps: DriveStep[] = [
  {
    element: '[data-tour="filter-chips"]',
    popover: {
      title: '🔍 1. فلاتر التخصصات والشهادات المهنية',
      description:
        'تتيح لك تصفية قائمة الاختبارات فورياً بحسب شهادتك المستهدفة: CIA، CMA، CPA، CFE، أو CISA لتصل للاختبارات التي تناسب مسارك المهني بسهولة.',
      side: 'bottom',
      align: 'start',
    },
  },
  {
    element: '[data-tour="test-cards-first-three"], [data-tour="test-card-first"]',
    popover: {
      title: '📝 2. بطاقات الاختبارات وساعات الـ CPE',
      description:
        'توضح بطاقات الاختبارات تفاصيل ساعات التعليم المهني المستمر (CPE)، ومدة الاختبار، ونسبة النجاح. بالضغط على أي اختبار يمكنك استعراض باقاته وإضافته للسلة.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="cart-trigger"]',
    popover: {
      title: '🛒 3. سلة الباقات وتأكيد الحجز للبدء',
      description:
        'تجمع اختباراتك المختارة مع تطبيق خصم فوري وتلقائي للباقات التراكمية بحسب عدد الساعات. بعد اختيار اختباراتك وإضافتها إلى السلة، يجب عليك فتح السلة والضغط على زر «تأكيد حجز هذه الاختبارات» لتأكيد الباقة حتى تتمكن من البدء في حل الاختبارات داخلها — فلن يمكنك حل اختبارات الباقة إلا بعد الضغط على تأكيد الباقة أولاً. كما يمكنك اختيار وحل أي اختبار بشكل فردي مباشر إذا رغبت في ذلك.',
      side: 'bottom',
      align: 'end',
    },
  },
  {
    element: '[data-tour="nav-cart"]',
    popover: {
      title: '🛍️ 4. الوصول إلى السلة من القائمة الجانبية',
      description:
        'إذا أردت أيضاً الوصول إلى السلة وفتحها في أي وقت، يمكنك الضغط هنا على زر «السلة» الموجود أسفل زر «الاختبارات» في القائمة الجانبية.',
      side: 'left',
      align: 'start',
    },
  },
];

export const startFullBigTour = () => {
  const inst = createTour(testsTourSteps);
  inst.drive();
  return inst;
};
