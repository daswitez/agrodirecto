import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';
import type { MarketplaceResult, ProductCategory, ProductPublication, Profile, ProximitySortOrder, PublicationForm, PublicationStatus } from '../types/auth';
import { validatePublicationForm } from '../validation/publication';
import { isWithinSantaCruz } from '../utils/geo';

const BUCKET = 'publication-images';

function normalizeText(value?: string | null) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function normalizeNumber(value?: string | number | null) {
  if (typeof value === 'number') return Number.isNaN(value) ? null : value;
  if (typeof value !== 'string') return null;
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? null : parsed;
}

function generateFilePath(userId: string, uri: string, mimeType?: string | null) {
  const extensionFromMime = mimeType?.split('/')[1]?.replace('jpeg', 'jpg');
  const extensionFromUri = uri.split('.').pop()?.split('?')[0];
  const extension = extensionFromMime || extensionFromUri || 'jpg';
  return `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
}

async function uploadPhoto(userId: string, asset: { uri: string; mimeType?: string | null; base64?: string | null }) {
  let payload: ArrayBuffer;

  if (asset.base64) {
    payload = decode(asset.base64);
  } else {
    const response = await fetch(asset.uri);
    payload = await response.arrayBuffer();
  }

  const path = generateFilePath(userId, asset.uri, asset.mimeType);

  const { error } = await supabase.storage.from(BUCKET).upload(path, payload, {
    contentType: asset.mimeType ?? 'image/jpeg',
    upsert: false,
  });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export const publicationService = {
  async listByProducer(producerId: string) {
    const { data, error } = await supabase
      .from('product_publications')
      .select('*')
      .eq('producer_id', producerId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as ProductPublication[];
  },

  async getById(publicationId: string) {
    const { data, error } = await supabase
      .from('product_publications')
      .select('*')
      .eq('id', publicationId)
      .single();

    if (error) throw error;
    return data as ProductPublication;
  },

  async create(publication: PublicationForm, profile: Profile) {
    if (profile.role !== 'producer') {
      throw new Error('Solo una cuenta de productor puede publicar productos');
    }

    const validated = validatePublicationForm({ ...publication, status: 'published' });
    const payload = {
      producer_id: profile.id,
      origin_profile_id: profile.id,
      product_name: validated.product_name.trim(),
      category: normalizeText(validated.category),
      quantity_kg: normalizeNumber(validated.quantity_kg) ?? 0,
      unit_price: normalizeNumber(validated.unit_price),
      currency: validated.currency.trim() || 'BOB',
      unit_of_measure: validated.unit_of_measure,
      available_from: normalizeText(validated.available_from),
      available_until: normalizeText(validated.available_until),
      description: normalizeText(validated.description),
      status: 'published' as const,
      photo_urls: validated.photo_urls,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase.from('product_publications').insert(payload).select('*').single();
    if (error) throw error;
    return data as ProductPublication;
  },

  async update(publicationId: string, publication: PublicationForm) {
    const validated = validatePublicationForm(publication);
    const payload = {
      product_name: validated.product_name.trim(),
      category: normalizeText(validated.category),
      quantity_kg: normalizeNumber(validated.quantity_kg) ?? 0,
      unit_price: normalizeNumber(validated.unit_price),
      currency: validated.currency.trim() || 'BOB',
      unit_of_measure: validated.unit_of_measure,
      available_from: normalizeText(validated.available_from),
      available_until: normalizeText(validated.available_until),
      description: normalizeText(validated.description),
      status: validated.status,
      photo_urls: validated.photo_urls,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('product_publications')
      .update(payload)
      .eq('id', publicationId)
      .select('*')
      .single();

    if (error) throw error;
    return data as ProductPublication;
  },

  async softRemove(publicationId: string) {
    const { error } = await supabase
      .from('product_publications')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', publicationId);
    if (error) throw error;
  },

  async listMarketplace() {
    const { data, error } = await supabase
      .from('product_publications')
      .select('*')
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as ProductPublication[];
  },

  async searchByProximity(
    lat: number,
    lng: number,
    radiusKm: number,
    maxResults = 100,
    category?: ProductCategory | null,
    sortOrder: ProximitySortOrder = 'nearest',
  ) {
    if (!isWithinSantaCruz({ latitude: lat, longitude: lng })) {
      throw new Error('La ubicación de referencia debe estar dentro de Santa Cruz.');
    }
    if (![10, 25, 50, 100].includes(radiusKm)) {
      throw new Error('Seleccioná un radio válido: 10, 25, 50 o 100 km.');
    }

    const { data, error } = await supabase.rpc('search_publications_by_distance', {
      buyer_lat: lat,
      buyer_lng: lng,
      radius_km: radiusKm,
      max_results: maxResults,
      filter_category: category ?? null,
      sort_order: sortOrder,
    });

    if (error) throw error;
    return (data ?? []) as MarketplaceResult[];
  },

  async uploadPhotos(userId: string, assets: Array<{ uri: string; mimeType?: string | null; base64?: string | null }>) {
    const urls: string[] = [];
    for (const asset of assets) {
      const url = await uploadPhoto(userId, asset);
      urls.push(url);
    }
    return urls;
  },

  statusLabel(status: PublicationStatus) {
    switch (status) {
      case 'draft': return 'Borrador';
      case 'published': return 'Disponible';
      case 'paused': return 'Pausado';
      case 'sold_out': return 'Agotado';
      default: return status;
    }
  },
};
