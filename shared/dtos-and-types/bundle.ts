export interface ConfirmBundleDto {
  variantIds: string[];
}

export interface ProgressBundleDto {
  testVariantId: string;
}

export interface AddBundleItemsDto {
  testVariantId?: string;
  variantIds?: string[];
}

export interface ActiveBundleItem {
  variantId: string;
  testId: string;
  testTitle: string;
  arabicTitle: string;
  englishTitle: string;
  cert?: string | null;
  tierName?: string | null;
  hours: number;
  duration: number;
  questionCount: number;
  price: number;
  finished: boolean;
  finishedAt?: Date | string | null;
}

export interface ActiveBundleLock {
  id: string;
  userId: string;
  createdAt: Date | string;
  tests: ActiveBundleItem[];
  totalHours: number;
  originalPrice: number;
  discountPercentage: number;
  discountedPrice: number;
  discountAmount: number;
  nextTier?: any;
}

export interface ActiveLock {
  type: 'bundle';
  isBundle: true;
  isReadyForPayment: boolean;
  finishedCount: number;
  totalCount: number;
  items: any[];
  payablePrice: number;
  originalPrice: number;
  discountPercentage: number;
  discountAmount: number;
  totalCpe: number;
  bundle?: ActiveBundleLock | null;
}
