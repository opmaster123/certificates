import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, CertType } from '@prisma/client';
import { attachMetrics } from '@shared/pricing';
import {
  PaginatedTestVariantsResponseDto,
  type TestVariantItem,
} from '@shared/dtos-and-types/paginated-test-variants-response.dto';
import { TestVariantDetailResponseDto } from '@shared/dtos-and-types/test-variant-detail-response.dto';

const TIER_ORDER: Record<string, number> = {
  SMALL: 1,
  MEDIUM: 2,
  LARGE: 3,
};

@Injectable()
export class TestVariantsService {
  private readonly logger = new Logger(TestVariantsService.name);

  constructor(private readonly prisma: PrismaService) {}

  private sortVariantsWithMetrics(variants: any[]) {
    return [...variants]
      .sort(
        (a, b) =>
          (TIER_ORDER[String(a.tierName).toUpperCase()] || 0) -
          (TIER_ORDER[String(b.tierName).toUpperCase()] || 0),
      )
      .map((v) => attachMetrics({ ...v }));
  }

  async findAll(query?: {
    page?: number;
    cert?: string;
    search?: string;
    sort?: string;
  }) {
    const page = query?.page && query.page > 0 ? query.page : 1;
    const testsPerPage = 9;
    const skip = (page - 1) * testsPerPage;
    const sort = query?.sort || 'default';

    const where: Prisma.TestWhereInput = {};
    const validCertValues = new Set<string>(Object.values(CertType));

    if (query?.cert) {
      const certs = query.cert
        .split(',')
        .map((c) => c.trim().toUpperCase())
        .filter((c) => validCertValues.has(c));
      if (certs.length > 0) {
        where.cert = { in: certs as CertType[] };
      }
    }

    const trimmedSearch = query?.search?.trim();
    if (trimmedSearch) {
      const orConditions: Prisma.TestWhereInput[] = [
        { arabicTitle: { contains: trimmedSearch, mode: 'insensitive' } },
        { englishTitle: { contains: trimmedSearch, mode: 'insensitive' } },
        { desc: { contains: trimmedSearch, mode: 'insensitive' } },
      ];
      const upperSearch = trimmedSearch.toUpperCase();
      if (validCertValues.has(upperSearch)) {
        orConditions.push({ cert: { equals: upperSearch as CertType } });
      }
      where.OR = orConditions;
    }

    let pageTests: any[] = [];
    let total = 0;

    if (
      sort === 'price-asc' ||
      sort === 'hours-desc' ||
      sort === 'questions-desc'
    ) {
      const allMatchingTests = await this.prisma.test.findMany({
        where,
        include: { variants: true },
      });

      const prepared = allMatchingTests.map((test) => ({
        ...test,
        variants: this.sortVariantsWithMetrics(test.variants),
      }));

      prepared.sort((a, b) => {
        if (sort === 'price-asc') {
          const priceA = a.variants[0]?.price ?? 0;
          const priceB = b.variants[0]?.price ?? 0;
          if (priceA !== priceB) return priceA - priceB;
        } else if (sort === 'hours-desc') {
          const hoursA = a.variants[a.variants.length - 1]?.hours ?? 0;
          const hoursB = b.variants[b.variants.length - 1]?.hours ?? 0;
          if (hoursB !== hoursA) return hoursB - hoursA;
        } else if (sort === 'questions-desc') {
          const qA = a.variants[a.variants.length - 1]?.questionCount ?? 0;
          const qB = b.variants[b.variants.length - 1]?.questionCount ?? 0;
          if (qB !== qA) return qB - qA;
        }
        return (a.arabicTitle || '').localeCompare(b.arabicTitle || '', 'ar');
      });

      total = prepared.length;
      pageTests = prepared.slice(skip, skip + testsPerPage);
    } else {
      const orderBy: Prisma.TestOrderByWithRelationInput =
        sort === 'title-asc' ? { arabicTitle: 'asc' } : { id: 'asc' };

      const [tests, count] = await Promise.all([
        this.prisma.test.findMany({
          where,
          include: { variants: true },
          skip,
          take: testsPerPage,
          orderBy,
        }),
        this.prisma.test.count({ where }),
      ]);

      total = count;
      pageTests = tests.map((test) => ({
        ...test,
        variants: this.sortVariantsWithMetrics(test.variants),
      }));
    }

    const items: TestVariantItem[] = pageTests.flatMap((test) => {
      const testMeta = {
        id: test.id,
        title: test.arabicTitle || test.englishTitle || 'اختبار التقييم',
        arabicTitle: test.arabicTitle,
        englishTitle: test.englishTitle,
        cert: test.cert,
        desc: test.desc,
      };
      return test.variants.map((v: any) => ({
        id: v.id,
        testId: v.testId,
        tierName: v.tierName,
        hours: v.hours,
        duration: v.duration,
        questionCount: v.questionCount,
        price: v.price,
        test: testMeta,
      }));
    });

    const hasMore = skip + pageTests.length < total;

    return new PaginatedTestVariantsResponseDto({
      items,
      total,
      page,
      limit: testsPerPage,
      hasMore,
    });
  }

  async findOne(id: string) {
    const variant: any = await this.prisma.testVariant.findUnique({
      where: { id },
      include: {
        test: {
          include: {
            questions: true,
          },
        },
      },
    });
    if (!variant) {
      throw new NotFoundException(`Test variant with ID "${id}" not found`);
    }

    this.logger.log(`Test variant loaded: ${id} (${variant.test.cert} - ${variant.tierName}, ${variant.test.questions?.length ?? 0} questions)`);
    attachMetrics(variant);
    const questions = variant.test.questions.slice(0, variant.questionCount);
    const { questions: _, ...testWithoutQuestions } = variant.test;
    const result = {
      ...variant,
      test: testWithoutQuestions,
      questions,
    };
    return new TestVariantDetailResponseDto(result);
  }
}
