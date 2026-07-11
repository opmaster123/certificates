import { API_BASE_URL } from "./config";
import { Certificate } from "@shared/dtos-and-types/certificate";
import { toast } from "sonner";

export interface FreeCertificateOption {
  variantId: string;
  testId: string;
  cert: string;
  arabicTitle: string;
  englishTitle: string;
  desc: string;
  hours: number;
}

export const certificatesService = {
  async getMyCertificates(params?: {
    page?: number;
    cert?: string;
    limit?: number;
  }): Promise<any> {
    try {
      const query = new URLSearchParams();
      if (params?.page) query.append("page", params.page.toString());
      if (params?.cert) query.append("cert", params.cert);
      if (params?.limit) query.append("limit", params.limit.toString());

      const queryString = query.toString();
      const url = `${API_BASE_URL}/certificates/my${queryString ? `?${queryString}` : ""}`;

      const response = await fetch(url, {
        credentials: "include",
      });
      if (!response.ok) {
        toast.error("فشل في تحميل الشهادات الخاصة بك");
        return {
          items: [],
          data: [],
          total: 0,
          page: 1,
          limit: 0,
          hasMore: false,
        };
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        return {
          items: data,
          data: data,
          total: data.length,
          page: 1,
          limit: data.length,
          hasMore: false,
        };
      }
      return data;
    } catch (err: any) {
      toast.error(err?.message || "فشل في تحميل الشهادات الخاصة بك");
      return {
        items: [],
        data: [],
        total: 0,
        page: 1,
        limit: 0,
        hasMore: false,
      };
    }
  },

  async getCertificateByIdentifier(identifier: string): Promise<Certificate | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/certificates/${identifier}`);
      if (!response.ok) {
        toast.error("الشهادة المطلوبة غير موجودة أو انتهت صلاحيتها");
        return null;
      }
      return await response.json();
    } catch (err: any) {
      toast.error(err?.message || "فشل في تحميل الشهادة");
      return null;
    }
  },

  async updateCertificateDates(
    id: string,
    dates: { startDate: string; endDate: string },
  ): Promise<Certificate | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/certificates/${id}/dates`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dates),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "فشل تحديث تواريخ الشهادة");
        return null;
      }
      return data;
    } catch (err: any) {
      toast.error(err?.message || "فشل تحديث تواريخ الشهادة");
      return null;
    }
  },

  async getAllMyCertificates(cert?: string): Promise<Certificate[]> {
    const res = await this.getMyCertificates({ limit: 1000, cert });
    return res?.items || res?.data || (Array.isArray(res) ? res : []);
  },

  async getFreeOptions(cert?: string): Promise<FreeCertificateOption[]> {
    try {
      const query = cert ? `?cert=${encodeURIComponent(cert)}` : "";
      const response = await fetch(`${API_BASE_URL}/certificates/free-options${query}`, {
        credentials: "include",
      });
      if (!response.ok) {
        toast.error("فشل في تحميل موضوعات الشهادة المجانية");
        return [];
      }
      return await response.json();
    } catch (err: any) {
      toast.error(err?.message || "فشل في تحميل موضوعات الشهادة المجانية");
      return [];
    }
  },

  async claimFreeCertificate(testVariantId: string): Promise<Certificate | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/certificates/claim-free`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ testVariantId }),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "فشل في إصدار الشهادة المجانية");
        return null;
      }
      return data;
    } catch (err: any) {
      toast.error(err?.message || "فشل في إصدار الشهادة المجانية");
      return null;
    }
  },
};
