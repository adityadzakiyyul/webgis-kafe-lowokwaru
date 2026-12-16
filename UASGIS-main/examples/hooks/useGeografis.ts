'use client';

import { useState, useEffect } from 'react';
import type { KelurahanGeoJSON, POIGeoJSON, TitikSurveiGeoJSON } from '@/types';
import { geografisService } from '@/services/geografis.service';

/**
 * Hook untuk fetch data kelurahan
 */
export function useKelurahan(includeStats = true) {
  const [data, setData] = useState<KelurahanGeoJSON | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const result = await geografisService.getKelurahan(includeStats);
        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [includeStats]);

  return { data, loading, error };
}

/**
 * Hook untuk fetch POI dengan filter
 */
export function usePOI(params?: {
  kelurahan_id?: number;
  kategori?: string;
  radius?: number;
  lat?: number;
  lon?: number;
}) {
  const [data, setData] = useState<POIGeoJSON | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const result = await geografisService.getPOI(params);
        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [params?.kelurahan_id, params?.kategori, params?.radius, params?.lat, params?.lon]);

  return { data, loading, error, refetch: () => {} };
}

/**
 * Hook untuk fetch titik survei
 */
export function useTitikSurvei(params?: {
  kelurahan_id?: number;
  surveyor_id?: number;
  status?: string;
}) {
  const [data, setData] = useState<TitikSurveiGeoJSON | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        
        const searchParams = new URLSearchParams({ format: 'geojson' });
        if (params?.kelurahan_id) searchParams.set('kelurahan_id', params.kelurahan_id.toString());
        if (params?.surveyor_id) searchParams.set('surveyor_id', params.surveyor_id.toString());
        if (params?.status) searchParams.set('status', params.status);

        const response = await fetch(`/api/survei/titik?${searchParams}`);
        if (!response.ok) throw new Error('Failed to fetch titik survei');
        
        const result = await response.json();
        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [params?.kelurahan_id, params?.surveyor_id, params?.status]);

  return { data, loading, error };
}

/**
 * Hook untuk dashboard stats
 */
export function useDashboardStats() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const response = await fetch('/api/dashboard/stats');
        if (!response.ok) throw new Error('Failed to fetch stats');
        
        const result = await response.json();
        setData(result.data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { data, loading, error };
}
