/**
 * Service untuk mengakses API Geografis
 */

import type {
  KelurahanGeoJSON,
  POIGeoJSON,
  APIResponse,
  POIFormInput,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

class GeografisService {
  /**
   * Get semua kelurahan dalam format GeoJSON
   */
  async getKelurahan(includeStats = true): Promise<KelurahanGeoJSON> {
    const params = new URLSearchParams({
      format: 'geojson',
      include_stats: includeStats.toString(),
    });

    const response = await fetch(`${API_BASE}/api/geografis/kelurahan?${params}`, {
      cache: 'force-cache', // Cache untuk data geografis yang jarang berubah
      next: { revalidate: 3600 }, // Revalidate setiap 1 jam
    });

    if (!response.ok) {
      throw new Error('Failed to fetch kelurahan data');
    }

    return response.json();
  }

  /**
   * Get detail satu kelurahan
   */
  async getKelurahanById(id: number) {
    const response = await fetch(`${API_BASE}/api/geografis/kelurahan/${id}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch kelurahan ${id}`);
    }

    return response.json();
  }

  /**
   * Get POI dengan berbagai filter
   */
  async getPOI(params?: {
    kelurahan_id?: number;
    kategori?: string;
    radius?: number;
    lat?: number;
    lon?: number;
  }): Promise<POIGeoJSON> {
    const searchParams = new URLSearchParams({
      format: 'geojson',
    });

    if (params?.kelurahan_id) {
      searchParams.set('kelurahan_id', params.kelurahan_id.toString());
    }
    if (params?.kategori) {
      searchParams.set('kategori', params.kategori);
    }
    if (params?.radius && params?.lat && params?.lon) {
      searchParams.set('radius', params.radius.toString());
      searchParams.set('lat', params.lat.toString());
      searchParams.set('lon', params.lon.toString());
    }

    const response = await fetch(`${API_BASE}/api/geografis/poi?${searchParams}`);

    if (!response.ok) {
      throw new Error('Failed to fetch POI data');
    }

    return response.json();
  }

  /**
   * Tambah POI baru
   */
  async createPOI(data: POIFormInput): Promise<APIResponse> {
    const response = await fetch(`${API_BASE}/api/geografis/poi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create POI');
    }

    return response.json();
  }

  /**
   * Update POI
   */
  async updatePOI(id: number, data: Partial<POIFormInput>): Promise<APIResponse> {
    const response = await fetch(`${API_BASE}/api/geografis/poi/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update POI');
    }

    return response.json();
  }

  /**
   * Delete POI
   */
  async deletePOI(id: number): Promise<APIResponse> {
    const response = await fetch(`${API_BASE}/api/geografis/poi/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete POI');
    }

    return response.json();
  }
}

export const geografisService = new GeografisService();
