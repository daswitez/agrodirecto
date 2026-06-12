import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Svg, { Path } from 'react-native-svg';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { publicationService } from '../../services/publicationService';
import { colors } from '../../theme';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { ProductPublication } from '../../types/auth';
import { sx, sy } from '../../utils/scale';
import { availabilityStatusLabel, formatAvailability, isPreventa } from '../../utils/geo';

function money(amount?: number | null, currency = 'BOB') {
  if (typeof amount !== 'number') return 'Precio no definido';
  return `${currency} ${amount.toFixed(2)}`;
}

type Props = NativeStackScreenProps<RoleStackParamList, 'Publications'>;

export default function ProducerPublicationsScreen({ navigation }: Props) {
  const { profile } = useAuth();
  const [items, setItems] = useState<ProductPublication[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const data = await publicationService.listByProducer(profile.id);
      setItems(data);
    } catch (error: any) {
      Alert.alert('No pudimos cargar tus cosechas', error?.message ?? 'Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleDelete(item: ProductPublication) {
    Alert.alert(
      '¿Eliminar publicación?',
      `La publicación "${item.product_name}" se archivará y no aparecerá en el marketplace.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await publicationService.softRemove(item.id);
              setItems((prev) => prev.filter((entry) => entry.id !== item.id));
            } catch (error: any) {
              Alert.alert('No pudimos eliminar', error?.message ?? 'Intenta de nuevo.');
            }
          },
        },
      ]
    );
  }

  return (
    <RoleGuard allowedRoles={['producer']}>
      <AppShell
        navigation={navigation}
        title="Mis publicaciones"
        subtitle="Fotos, precios y disponibilidad"
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            !loading && items.length === 0 && styles.contentCentered,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {loading ? <Text style={styles.stateText}>Cargando cosechas...</Text> : null}

          {!loading && items.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Svg width={sx(48)} height={sx(48)} viewBox="0 0 24 24" fill="none">
                  <Path d="M12 20V12" stroke={colors.oliveLight} strokeWidth={1.8} strokeLinecap="round" />
                  <Path d="M12 12C12 8.5 9.8 5.7 6 4.5C5.7 8.6 7.7 11.7 12 12Z" stroke={colors.oliveLight} strokeWidth={1.8} strokeLinejoin="round" />
                  <Path d="M12 14C12 10.5 14.2 7.7 18 6.5C18.3 10.6 16.3 13.7 12 14Z" stroke={colors.oliveLight} strokeWidth={1.8} strokeLinejoin="round" />
                  <Path d="M8 20H16" stroke={colors.oliveLight} strokeWidth={1.8} strokeLinecap="round" />
                </Svg>
              </View>
              <Text style={styles.emptyTitle}>Sin publicaciones aún</Text>
              <Text style={styles.emptyBody}>
                Publicá tu primera cosecha con fotos, precio y fechas de disponibilidad.
              </Text>
              <Pressable style={styles.createBtn} onPress={() => navigation.navigate('EditPublication')}>
                <Text style={styles.createBtnText}>+ Nueva publicación</Text>
              </Pressable>
            </View>
          ) : null}

          {!loading && items.length > 0 ? (
            <Pressable style={styles.createBtn} onPress={() => navigation.navigate('EditPublication')}>
              <Text style={styles.createBtnText}>+ Nueva publicación</Text>
            </Pressable>
          ) : null}

          {items.map((item) => (
            <View key={item.id} style={styles.card}>
              {item.photo_urls?.[0] ? <Image source={{ uri: item.photo_urls[0] }} style={styles.cover} /> : null}
              <View style={styles.cardBody}>
                <View style={styles.headerRow}>
                  <View style={styles.headerText}>
                    <Text style={styles.productName}>{item.product_name}</Text>
                    <View style={[
                      styles.availabilityBadge,
                      item.status === 'published' && isPreventa(item.available_from) && styles.preventaBadge,
                    ]}>
                      <Text style={[
                        styles.availabilityBadgeText,
                        item.status === 'published' && isPreventa(item.available_from) && styles.preventaBadgeText,
                      ]}>
                        {item.status === 'published'
                          ? availabilityStatusLabel(item.available_from)
                          : publicationService.statusLabel(item.status)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.photo_urls?.length ?? 0} foto(s)</Text>
                  </View>
                </View>

                <Text style={styles.price}>{money(item.unit_price, item.currency)}</Text>
                <Text style={styles.metaText}>
                  Cantidad: {item.quantity_kg} {item.unit_of_measure ?? 'kg'}
                </Text>
                {item.category ? (
                  <Text style={styles.metaText}>Categoría: {item.category}</Text>
                ) : null}
                {item.available_from ? (
                  <Text style={styles.metaText}>{formatAvailability(item.available_from, item.available_until)}</Text>
                ) : null}

                <View style={styles.actionsRow}>
                  <Pressable style={styles.secondaryBtn} onPress={() => navigation.navigate('EditPublication', { publicationId: item.id })}>
                    <Text style={styles.secondaryBtnText}>Editar</Text>
                  </Pressable>
                  <Pressable style={styles.dangerBtn} onPress={() => handleDelete(item)}>
                    <Text style={styles.dangerBtnText}>Eliminar</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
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
  contentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  createBtn: {
    height: sy(50),
    borderRadius: 16,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  createBtnText: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  stateText: {
    fontSize: sx(14),
    color: colors.textMuted,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    gap: sy(12),
    paddingHorizontal: sx(20),
  },
  emptyIconWrap: {
    width: sx(80),
    height: sx(80),
    borderRadius: sx(40),
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: sy(4),
  },
  emptyTitle: {
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.textDark,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: sx(14),
    lineHeight: sy(20),
    color: colors.textMuted,
    textAlign: 'center',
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
    height: sy(180),
    backgroundColor: '#ddd',
  },
  cardBody: {
    padding: sx(16),
    gap: sy(8),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: sx(12),
  },
  headerText: {
    flex: 1,
    gap: sy(4),
  },
  productName: {
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.textDark,
  },
  badge: {
    backgroundColor: colors.oliveLight,
    borderRadius: 999,
    paddingHorizontal: sx(10),
    paddingVertical: sy(6),
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.olive,
  },
  availabilityBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: sx(9),
    paddingVertical: sy(4),
    backgroundColor: colors.oliveLight,
  },
  availabilityBadgeText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.olive,
  },
  preventaBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  preventaBadgeText: {
    color: '#92400E',
  },
  price: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.olive,
  },
  metaText: {
    fontSize: sx(13),
    color: colors.textMuted,
    lineHeight: sy(18),
  },
  actionsRow: {
    flexDirection: 'row',
    gap: sx(10),
    marginTop: sy(8),
  },
  secondaryBtn: {
    flex: 1,
    height: sy(44),
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: colors.olive,
    fontSize: sx(14),
    fontWeight: '700',
  },
  dangerBtn: {
    flex: 1,
    height: sy(44),
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: {
    color: colors.error,
    fontSize: sx(14),
    fontWeight: '700',
  },
});
