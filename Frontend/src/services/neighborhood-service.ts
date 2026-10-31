import { apiRequest } from "@/services/http-client";

interface ApiResponse<T> {
  data: T;
}

export async function getNeighborhoods(city = "اردبیل"): Promise<string[]> {
  try {
    const res = await apiRequest<ApiResponse<string[]>>("/api/v1/locations/neighborhoods", {
      query: { city },
    });
    return res.data || [];
  } catch {
    return [];
  }
}

export async function addNeighborhood(name: string, city = "اردبیل"): Promise<string[]> {
  try {
    const res = await apiRequest<ApiResponse<string[]>>("/api/v1/locations/neighborhoods", {
      method: "POST",
      body: { name, city },
    });
    return res.data || [];
  } catch {
    return [];
  }
}
