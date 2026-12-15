import { axiosInstance } from "@/lib/axiosInstance";
import type { Rab, RabListResult, RabMasterItem, RabMasterItemPayload, RabPayload, RabPhoto, RabStatus } from "@/types/rab";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  total?: number;
}

const authHeaders = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });

export interface RabListOptions {
  limit: number;
  offset: number;
  status?: RabStatus;
  search?: string;
}

export const rabService = {
  async getRabs(accessToken: string, options: RabListOptions): Promise<RabListResult> {
    const response = await axiosInstance.get<ApiResponse<Rab[]>>("/api/rab", {
      headers: authHeaders(accessToken),
      params: options,
    });
    return { items: response.data.data ?? [], total: response.data.total ?? 0 };
  },

  async getRab(id: string, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.get<ApiResponse<Rab>>(`/api/rab/${id}`, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async createRab(payload: RabPayload, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.post<ApiResponse<Rab>>("/api/rab", payload, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async updateRab(id: string, payload: RabPayload, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.put<ApiResponse<Rab>>(`/api/rab/${id}`, payload, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async deleteRab(id: string, accessToken: string): Promise<void> {
    await axiosInstance.delete(`/api/rab/${id}`, { headers: authHeaders(accessToken) });
  },

  async submitRab(id: string, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.post<ApiResponse<Rab>>(`/api/rab/${id}/submit`, {}, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async approveRab(id: string, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.post<ApiResponse<Rab>>(`/api/rab/${id}/approve`, {}, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async rejectRab(id: string, note: string, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.post<ApiResponse<Rab>>(`/api/rab/${id}/reject`, { note }, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async duplicateRab(id: string, accessToken: string): Promise<Rab> {
    const response = await axiosInstance.post<ApiResponse<Rab>>(`/api/rab/${id}/duplicate`, {}, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async downloadPdf(id: string, accessToken: string): Promise<Blob> {
    const response = await axiosInstance.get(`/api/rab/${id}/print`, { headers: authHeaders(accessToken), responseType: "blob" });
    return response.data as Blob;
  },

  async uploadPhoto(id: string, file: File, caption: string, accessToken: string): Promise<RabPhoto> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("caption", caption);
    const response = await axiosInstance.post<ApiResponse<RabPhoto>>(`/api/rab/${id}/photos`, formData, {
      // axiosInstance default-nya JSON; multipart membuat axios menambahkan boundary sendiri.
      headers: { ...authHeaders(accessToken), "Content-Type": "multipart/form-data" },
    });
    return response.data.data;
  },

  async getPhotoBlob(id: string, photoId: number, accessToken: string): Promise<Blob> {
    const response = await axiosInstance.get(`/api/rab/${id}/photos/${photoId}`, { headers: authHeaders(accessToken), responseType: "blob" });
    return response.data as Blob;
  },

  async deletePhoto(id: string, photoId: number, accessToken: string): Promise<void> {
    await axiosInstance.delete(`/api/rab/${id}/photos/${photoId}`, { headers: authHeaders(accessToken) });
  },

  async getMasterItems(accessToken: string, params: { search?: string; category?: string; active?: boolean } = {}): Promise<RabMasterItem[]> {
    const response = await axiosInstance.get<ApiResponse<RabMasterItem[]>>("/api/rab/master-items", {
      headers: authHeaders(accessToken),
      params,
    });
    return response.data.data ?? [];
  },

  async createMasterItem(payload: RabMasterItemPayload, accessToken: string): Promise<RabMasterItem> {
    const response = await axiosInstance.post<ApiResponse<RabMasterItem>>("/api/rab/master-items", payload, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async updateMasterItem(id: number, payload: Partial<RabMasterItemPayload>, accessToken: string): Promise<RabMasterItem> {
    const response = await axiosInstance.put<ApiResponse<RabMasterItem>>(`/api/rab/master-items/${id}`, payload, { headers: authHeaders(accessToken) });
    return response.data.data;
  },

  async deleteMasterItem(id: number, accessToken: string): Promise<{ result: "deleted" | "deactivated"; message?: string }> {
    const response = await axiosInstance.delete<ApiResponse<{ result: "deleted" | "deactivated" }>>(`/api/rab/master-items/${id}`, {
      headers: authHeaders(accessToken),
    });
    return { result: response.data.data.result, message: response.data.message };
  },
};
