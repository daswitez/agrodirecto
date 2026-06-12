import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { publicationService } from '../../services/publicationService';
import {
  SANTA_CRUZ_CITY_CENTER,
  formatCoordinates,
  formatDistanceKm,
  formatAvailability,
  isPreventa,
  isWithinSantaCruz,
} from '../../utils/geo';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { MarketplaceResult, ProductCategory, ProximitySortOrder } from '../../types/auth';
import { PRODUCT_CATEGORY_OPTIONS } from '../../data/profileOptions';

const RADIUS_OPTIONS = [10, 25, 50, 100] as const;
type RadiusKm = (typeof RADIUS_OPTIONS)[number];

type ReferenceSource = 'city' | 'gps' | 'profile';

type Props = NativeStackScreenProps<RoleStackParamList, 'Marketplace'>;

function money(amount?: number | null, currency = 'BOB') {
  if (typeof amount !== 'number') return 'Precio no definido';
  return `${currency} ${amount.toFixed(2)}`;
}

export default function BuyerMarketplaceScreen({ navigation }: Props) {
  const { profile } = useAuth();

  const [radius, setRadius] = useState<RadiusKm>(25);
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const [sortOrder, setSortOrder] = useState<ProximitySortOrder>('nearest');
  const [coords, setCoords] = useState(SANTA_CRUZ_CITY_CENTER);
  const [referenceSource, setReferenceSource] = useState<ReferenceSource>('city');
  const [locating, setLocating] = useState(false);

  const [items, setItems] = useState<MarketplaceResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const profileCoords = profile?.latitude != null && profile?.longitude != null
    ? { latitude: profile.latitude, longitude: profile.longitude }
    : null;
  const hasValidProfileLocation = isWithinSantaCruz(profileCoords);

  function useCityReference() {
    setCoords(SANTA_CRUZ_CITY_CENTER);
    setReferenceSource('city');
    setError(null);
  }

  function useProfileReference() {
    if (!hasValidProfileLocation || !profileCoords) {
      setError('Tu perfil no tiene una ubicación válida dentro de Santa Cruz. Actualizala o usá la referencia de la ciudad.');
      return;
    }
    setCoords(profileCoords);
    setReferenceSource('profile');
    setError(null);
  }

  async function useGpsReference() {
    setLocating(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Necesitamos permiso de ubicación para usar tu posición actual.');
      }

      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const gpsCoords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      if (!isWithinSantaCruz(gpsCoords)) {
        throw new Error('Tu ubicación actual está fuera de Santa Cruz. Usá la referencia de Santa Cruz de la Sierra.');
      }

      setCoords(gpsCoords);
      setReferenceSource('gps');
    } catch (err: any) {
      setError(err?.message ?? 'No pudimos validar tu ubicación actual.');
    } finally {
      setLocating(false);
    }
  }

  const search = useCallback(async () => {
    if (!coords) return;

    setLoading(true);
    setError(null);

    try {
      const results = await publicationService.searchByProximity(
        coords.latitude,
        coords.longitude,
        radius,
        100,
        category,
        sortOrder,
      );
      setItems(results);
    } catch (err: any) {
      setError(err?.message ?? 'No pudimos cargar los productos. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [coords, radius, category, sortOrder]);

  // Search whenever coords or radius change (coords arrives async)
  useEffect(() => {
    if (coords) {
      search();
    }
  }, [search]);

  const referenceLabel = referenceSource === 'city'
    ? 'Santa Cruz de la Sierra'
    : referenceSource === 'profile'
      ? 'Ubicación guardada en tu perfil'
      : 'Tu ubicación GPS';

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <AppShell
        navigation={navigation}
        title="Buscar productos"
        subtitle="Productos disponibles cerca tuyo"
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            !loading && items.length === 0 && !error && styles.contentCentered,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.referenceCard}>
            <Text style={styles.referenceEyebrow}>Ubicación de referencia</Text>
            <Text style={styles.referenceTitle}>{referenceLabel}</Text>
            <Text style={styles.referenceCoords}>{formatCoordinates(coords)}</Text>
            <Text style={styles.referenceBody}>Las distancias del catálogo se calculan desde este punto.</Text>

            <View style={styles.referenceActions}>
              <Pressable
                style={[styles.referenceButton, referenceSource === 'city' && styles.referenceButtonActive]}
                onPress={useCityReference}
              >
                <Text style={[styles.referenceButtonText, referenceSource === 'city' && styles.referenceButtonTextActive]}>
                  Santa Cruz
                </Text>
              </Pressable>
              <Pressable
                style={[styles.referenceButton, referenceSource === 'gps' && styles.referenceButtonActive]}
                onPress={useGpsReference}
                disabled={locating}
              >
                <Text style={[styles.referenceButtonText, referenceSource === 'gps' && styles.referenceButtonTextActive]}>
                  {locating ? 'Validando...' : 'Mi GPS'}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.referenceButton,
                  referenceSource === 'profile' && styles.referenceButtonActive,
                  !hasValidProfileLocation && styles.referenceButtonDisabled,
                ]}
                onPress={useProfileReference}
              >
                <Text style={[styles.referenceButtonText, referenceSource === 'profile' && styles.referenceButtonTextActive]}>
                  Mi perfil
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Radius chips */}
          <View style={styles.chipRow}>
            <Text style={styles.chipLabel}>Radio de búsqueda</Text>
            <View style={styles.chips}>
              {RADIUS_OPTIONS.map((r) => (
                <Pressable
                  key={r}
                  style={[styles.chip, r === radius && styles.chipActive]}
                  onPress={() => setRadius(r)}
                >
                  <Text style={[styles.chipText, r === radius && styles.chipTextActive]}>
                    {r} km
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.chipRow}>
            <Text style={styles.chipLabel}>Ordenar por distancia</Text>
            <View style={styles.orderRow}>
              <Pressable
                style={[styles.orderChip, sortOrder === 'nearest' && styles.chipActive]}
                onPress={() => setSortOrder('nearest')}
              >
                <Text style={[styles.chipText, sortOrder === 'nearest' && styles.chipTextActive]}>Más cercanos</Text>
              </Pressable>
              <Pressable
                style={[styles.orderChip, sortOrder === 'farthest' && styles.chipActive]}
                onPress={() => setSortOrder('farthest')}
              >
                <Text style={[styles.chipText, sortOrder === 'farthest' && styles.chipTextActive]}>Más lejanos</Text>
              </Pressable>
            </View>
          </View>

          {/* Category filter chips — US07 */}
          <View style={styles.chipRow}>
            <Text style={styles.chipLabel}>Categoría</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryChips}
            >
              <Pressable
                style={[styles.categoryChip, category === null && styles.chipActive]}
                onPress={() => setCategory(null)}
              >
                <Text style={[styles.chipText, category === null && styles.chipTextActive]}>
                  Todas
                </Text>
              </Pressable>
              {PRODUCT_CATEGORY_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[styles.categoryChip, category === opt.value && styles.chipActive]}
                  onPress={() => setCategory(opt.value as ProductCategory)}
                >
                  <Text style={[styles.chipText, category === opt.value && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Loading state */}
          {loading ? (
            <View style={styles.stateWrap}>
              <ActivityIndicator size="large" color={colors.olive} />
              <Text style={styles.stateText}>Buscando productos cercanos...</Text>
            </View>
          ) : null}

          {/* Error state */}
          {!loading && error ? (
            <View style={styles.stateWrap}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryBtn} onPress={search}>
                <Text style={styles.retryBtnText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Empty state */}
          {!loading && !error && items.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No hay productos disponibles en este radio</Text>
              <Text style={styles.emptyBody}>
                No hay productos disponibles en {radius} km. Probá ampliar el radio.
              </Text>
            </View>
          ) : null}

          {/* Results list */}
          {!loading && !error && items.length > 0
            ? items.map((item) => (
                <Pressable
                  key={item.id}
                  style={styles.card}
                  onPress={() => navigation.navigate('ProductDetail', { result: item })}
                >
                  {item.photo_urls?.[0] ? (
                    <Image source={{ uri: item.photo_urls[0] }} style={styles.cover} />
                  ) : null}
                  <View style={styles.cardBody}>
                    <View style={styles.cardHeader}>
                      <Text style={styles.productName} numberOfLines={1}>
                        {item.product_name}
                      </Text>
                      <View style={styles.distanceBadge}>
                        <Text style={styles.distanceText}>
                          {formatDistanceKm(item.distance_km)}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.price}>{money(item.unit_price, item.currency)}</Text>

                    <Text style={styles.metaText}>
                      {item.quantity_kg} {item.unit_of_measure ?? 'kg'}
                      {item.category ? ` · ${item.category}` : ''}
                    </Text>

                    {item.available_from && isPreventa(item.available_from) ? (
                      <View style={styles.preventaBadge}>
                        <Text style={styles.preventaText}>
                          🌱 Preventa · {formatAvailability(item.available_from, item.available_until)}
                        </Text>
                      </View>
                    ) : item.available_from ? (
                      <Text style={styles.availText}>
                        {formatAvailability(item.available_from, item.available_until)}
                      </Text>
                    ) : null}

                    {item.municipality ? (
                      <Text style={styles.locationText}>{item.municipality}</Text>
                    ) : null}
                  </View>
                </Pressable>
              ))
            : null}
        </ScrollView>
      </AppShell>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: sx(20),
    paddingBottom: sy(40),
    gap: sy(14),
  },
  contentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  referenceCard: {
    backgroundColor: colors.olive,
    borderRadius: 20,
    padding: sx(18),
    gap: sy(5),
  },
  referenceEyebrow: {
    fontSize: sx(11),
    color: colors.textSubtleOnDark,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  referenceTitle: {
    fontSize: sx(18),
    color: colors.textOnDark,
    fontWeight: '700',
  },
  referenceCoords: {
    fontSize: sx(12),
    color: colors.textSubtleOnDark,
  },
  referenceBody: {
    marginTop: sy(4),
    fontSize: sx(12),
    lineHeight: sy(17),
    color: colors.textOnDark,
  },
  referenceActions: {
    flexDirection: 'row',
    gap: sx(7),
    marginTop: sy(10),
  },
  referenceButton: {
    flex: 1,
    minHeight: sy(38),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(5),
  },
  referenceButtonActive: {
    backgroundColor: colors.textOnDark,
    borderColor: colors.textOnDark,
  },
  referenceButtonDisabled: {
    opacity: 0.45,
  },
  referenceButtonText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.textOnDark,
    textAlign: 'center',
  },
  referenceButtonTextActive: {
    color: colors.olive,
  },
  chipRow: {
    gap: sy(8),
  },
  chipLabel: {
    fontSize: sx(12),
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  chips: {
    flexDirection: 'row',
    gap: sx(8),
  },
  orderRow: {
    flexDirection: 'row',
    gap: sx(8),
  },
  orderChip: {
    flex: 1,
    paddingVertical: sy(10),
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderInput,
    alignItems: 'center',
    backgroundColor: colors.bgCard,
  },
  chip: {
    flex: 1,
    paddingVertical: sy(10),
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderInput,
    alignItems: 'center',
    backgroundColor: colors.bgCard,
  },
  chipActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  chipText: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textMuted,
  },
  chipTextActive: {
    color: colors.textOnDark,
  },
  stateWrap: {
    alignItems: 'center',
    gap: sy(12),
    paddingVertical: sy(40),
  },
  stateText: {
    fontSize: sx(14),
    color: colors.textMuted,
    textAlign: 'center',
  },
  errorText: {
    fontSize: sx(14),
    color: colors.error,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: sx(24),
    paddingVertical: sy(10),
    borderRadius: 14,
    backgroundColor: colors.olive,
  },
  retryBtnText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  emptyState: {
    alignItems: 'center',
    gap: sy(10),
    paddingHorizontal: sx(20),
  },
  emptyTitle: {
    fontSize: sx(17),
    fontWeight: '700',
    color: colors.textDark,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: sx(14),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(20),
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  cover: {
    width: '100%',
    height: sy(160),
    backgroundColor: '#ddd',
  },
  cardBody: {
    padding: sx(14),
    gap: sy(6),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(8),
  },
  productName: {
    flex: 1,
    fontSize: sx(17),
    fontWeight: '700',
    color: colors.textDark,
  },
  distanceBadge: {
    backgroundColor: colors.oliveLight,
    borderRadius: 999,
    paddingHorizontal: sx(10),
    paddingVertical: sy(4),
  },
  distanceText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.olive,
  },
  price: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.olive,
  },
  metaText: {
    fontSize: sx(13),
    color: colors.textMuted,
  },
  availText: {
    fontSize: sx(12),
    color: colors.success,
    fontWeight: '600',
  },
  preventaBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.oliveLight,
    borderRadius: 999,
    paddingHorizontal: sx(10),
    paddingVertical: sy(4),
  },
  preventaText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.olive,
  },
  categoryChips: {
    flexDirection: 'row',
    gap: sx(8),
  },
  categoryChip: {
    paddingHorizontal: sx(14),
    paddingVertical: sy(10),
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderInput,
    alignItems: 'center',
    backgroundColor: colors.bgCard,
  },
  locationText: {
    fontSize: sx(12),
    color: colors.textMuted,
    fontStyle: 'italic',
  },
});
