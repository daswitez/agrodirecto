import React from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useCart } from '../../context/CartContext';
import { formatDistanceKm, formatAvailability, isPreventa } from '../../utils/geo';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';

type Props = NativeStackScreenProps<RoleStackParamList, 'ProductDetail'>;

function money(amount?: number | null, currency = 'BOB') {
  if (typeof amount !== 'number') return 'Precio no definido';
  return `${currency} ${amount.toFixed(2)}`;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function ProductDetailScreen({ navigation, route }: Props) {
  const { result } = route.params;
  const { addItem, isInCart, removeItem } = useCart();

  const inCart = isInCart(result.id);

  function handleCartToggle() {
    if (inCart) {
      removeItem(result.id);
      return;
    }
    if (result.unit_price == null) {
      Alert.alert('Sin precio', 'Este producto no tiene precio definido y no puede agregarse al carrito.');
      return;
    }
    addItem({
      id: result.id,
      product_name: result.product_name,
      producer_id: result.producer_id,
      producer_name: result.producer_name ?? 'Productor',
      quantity: 1,
      stock: result.quantity_kg,
      unit_price: result.unit_price,
      currency: result.currency,
      unit_of_measure: result.unit_of_measure,
      available_from: result.available_from,
      available_until: result.available_until,
    });
    Alert.alert(
      'Agregado al carrito',
      `"${result.product_name}" se agregó a tu carrito.`,
      [
        { text: 'Seguir comprando', style: 'cancel' },
        { text: 'Ver carrito', onPress: () => navigation.navigate('Cart') },
      ],
    );
  }

  // US23/R04 — guard: deleted or not published
  const isUnavailable =
    result.deleted_at != null || result.status !== 'published';

  if (isUnavailable) {
    return (
      <RoleGuard allowedRoles={['buyer']}>
        <AppShell navigation={navigation} title="Detalle del producto">
          <View style={styles.unavailableWrap}>
            <Text style={styles.unavailableTitle}>Producto no disponible</Text>
            <Text style={styles.unavailableBody}>
              Este producto ya no está disponible.
            </Text>
          </View>
        </AppShell>
      </RoleGuard>
    );
  }

  // US23/R03 — show distance only when producer has coords AND distance_km is present
  const hasProducerCoords =
    result.latitude != null && result.longitude != null;
  const showDistance = hasProducerCoords && typeof result.distance_km === 'number';

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <AppShell navigation={navigation} title={result.product_name}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Photo gallery */}
          {result.photo_urls?.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.gallery}
            >
              {result.photo_urls.map((uri, idx) => (
                <Image
                  key={`${uri}-${idx}`}
                  source={{ uri }}
                  style={styles.photo}
                />
              ))}
            </ScrollView>
          ) : null}

          {/* Product header */}
          <View style={styles.section}>
            <Text style={styles.productName}>{result.product_name}</Text>
            {result.category ? (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{result.category}</Text>
              </View>
            ) : null}
          </View>

          {/* Price & quantity */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Precio y disponibilidad</Text>
            <Row label="Precio" value={money(result.unit_price, result.currency)} />
            <Row
              label="Cantidad"
              value={`${result.quantity_kg} ${result.unit_of_measure ?? 'kg'}`}
            />
            {result.available_from && isPreventa(result.available_from) ? (
              <View style={styles.preventaRow}>
                <Text style={styles.rowLabel}>Disponibilidad</Text>
                <View style={styles.preventaBadge}>
                  <Text style={styles.preventaBadgeText}>
                    🌱 Preventa · {formatAvailability(result.available_from, result.available_until)}
                  </Text>
                </View>
              </View>
            ) : result.available_from ? (
              <Row
                label="Disponibilidad"
                value={formatAvailability(result.available_from, result.available_until)}
              />
            ) : null}
            {/* US23/R01 — show available_until only when not null */}
            {result.available_until ? (
              <Row
                label="Disponible hasta"
                value={new Date(result.available_until).toLocaleDateString('es-BO', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              />
            ) : null}
          </View>

          {/* Description */}
          {result.description ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Descripción</Text>
              <Text style={styles.descriptionText}>{result.description}</Text>
            </View>
          ) : null}

          {/* Producer info (US23/R02) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Productor</Text>
            {result.producer_name ? (
              <Row label="Nombre" value={result.producer_name} />
            ) : null}
            {result.municipality ? (
              <Row label="Municipio" value={result.municipality} />
            ) : null}
            {/* farm_name lives in profiles but is not on MarketplaceResult.
                The RPC joins profiles but doesn't return farm_name — skip silently. */}

            {/* US23/R03 — distance only when producer has coords */}
            {showDistance ? (
              <Row label="Distancia" value={formatDistanceKm(result.distance_km)} />
            ) : null}
          </View>

          {/* US10 — Carrito: agregar/quitar producto */}
          {result.status === 'published' && result.unit_price != null ? (
            <Pressable
              style={[styles.cartBtn, inCart && styles.cartBtnActive]}
              onPress={handleCartToggle}
            >
              <Text style={[styles.cartBtnText, inCart && styles.cartBtnTextActive]}>
                {inCart ? 'Quitar del carrito' : 'Agregar al carrito'}
              </Text>
            </Pressable>
          ) : null}

          {/* US06 — Preventa CTA: botón de reserva con seña 40% */}
          {result.available_from && isPreventa(result.available_from) && result.status === 'published' ? (
            <View style={styles.preventaCtaCard}>
              <Text style={styles.preventaCtaTitle}>Reservá con seña</Text>
              <Text style={styles.preventaCtaBody}>
                Asegurá tu lote pagando el 40% ahora. El saldo lo pagás cuando el producto esté disponible.
              </Text>
              <Pressable
                style={styles.preventaCtaBtn}
                onPress={() => navigation.navigate('PreventaCheckout', { result })}
              >
                <Text style={styles.preventaCtaBtnText}>Reservar con seña (40%)</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </AppShell>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: sx(20),
    paddingBottom: sy(40),
    gap: sy(16),
  },
  unavailableWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: sx(32),
    gap: sy(12),
  },
  unavailableTitle: {
    fontSize: sx(20),
    fontWeight: '700',
    color: colors.textDark,
    textAlign: 'center',
  },
  unavailableBody: {
    fontSize: sx(14),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(20),
  },
  gallery: {
    gap: sx(10),
  },
  photo: {
    width: sx(300),
    height: sy(220),
    borderRadius: 16,
    backgroundColor: '#ddd',
  },
  section: {
    gap: sy(8),
  },
  productName: {
    fontSize: sx(24),
    fontWeight: '700',
    color: colors.textDark,
    lineHeight: sy(30),
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.oliveLight,
    borderRadius: 999,
    paddingHorizontal: sx(12),
    paddingVertical: sy(5),
  },
  categoryBadgeText: {
    fontSize: sx(12),
    fontWeight: '700',
    color: colors.olive,
    textTransform: 'capitalize',
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: sx(16),
    gap: sy(10),
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: sx(12),
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: sy(2),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: sx(12),
  },
  rowLabel: {
    fontSize: sx(14),
    color: colors.textMuted,
    flex: 1,
  },
  rowValue: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
    flex: 2,
    textAlign: 'right',
  },
  descriptionText: {
    fontSize: sx(14),
    color: colors.textDark,
    lineHeight: sy(22),
  },
  preventaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: sx(12),
  },
  preventaBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.oliveLight,
    borderRadius: 999,
    paddingHorizontal: sx(12),
    paddingVertical: sy(5),
  },
  preventaBadgeText: {
    fontSize: sx(12),
    fontWeight: '700',
    color: colors.olive,
  },
  preventaCtaCard: {
    backgroundColor: colors.olive,
    borderRadius: 20,
    padding: sx(18),
    gap: sy(12),
  },
  preventaCtaTitle: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  preventaCtaBody: {
    fontSize: sx(13),
    color: colors.textSubtleOnDark,
    lineHeight: sy(19),
  },
  preventaCtaBtn: {
    backgroundColor: colors.gold,
    borderRadius: 14,
    paddingVertical: sy(14),
    alignItems: 'center',
  },
  preventaCtaBtnText: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textDark,
  },
  cartBtn: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    paddingVertical: sy(14),
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.olive,
  },
  cartBtnActive: {
    backgroundColor: colors.oliveLight,
    borderColor: colors.olive,
  },
  cartBtnText: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.olive,
  },
  cartBtnTextActive: {
    color: colors.olive,
  },
});
