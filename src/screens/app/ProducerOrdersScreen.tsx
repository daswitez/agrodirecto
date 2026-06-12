import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { useProducerOrders } from '../../context/ProducerOrdersContext';
import { orderService, paymentStatusLabel } from '../../services/orderService';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { OrderStatus, PaymentStatus, ProducerOrder } from '../../types/auth';

type Props = NativeStackScreenProps<RoleStackParamList, 'ProducerOrders'>;
type Filter = 'pending' | 'confirmed' | 'all' | 'cancelled';

function formatBOB(amount: number | null | undefined) {
  if (amount == null) return '—';
  return `BOB ${amount.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function orderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'open':        return 'Pendiente';
    case 'negotiating': return 'En negociación';
    case 'confirmed':   return 'Confirmado';
    case 'in_transit':  return 'En camino';
    case 'completed':   return 'Completado';
    case 'cancelled':   return 'Cancelado';
    default:            return status;
  }
}

function orderStatusColor(status: OrderStatus): { bg: string; text: string } {
  switch (status) {
    case 'open':        return { bg: '#FEF3C7', text: '#92400E' };
    case 'confirmed':   return { bg: '#DCFCE7', text: '#166534' };
    case 'cancelled':   return { bg: '#FEE2E2', text: '#991B1B' };
    default:            return { bg: colors.oliveLight, text: colors.olive };
  }
}

function paymentBadgeColor(status: PaymentStatus): { bg: string; text: string } {
  switch (status) {
    case 'pending_advance': return { bg: '#FEF3C7', text: '#92400E' };
    case 'balance_due':     return { bg: colors.oliveLight, text: colors.olive };
    case 'completed':       return { bg: '#DCFCE7', text: '#166534' };
    case 'cancelled':       return { bg: '#FEE2E2', text: '#991B1B' };
    default:                return { bg: colors.oliveLight, text: colors.olive };
  }
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'pending',   label: 'Pendientes' },
  { key: 'confirmed', label: 'Confirmados' },
  { key: 'all',       label: 'Todos' },
  { key: 'cancelled', label: 'Cancelados' },
];

function filterOrders(orders: ProducerOrder[], filter: Filter): ProducerOrder[] {
  switch (filter) {
    case 'pending':   return orders.filter((o) => o.status === 'open' || o.status === 'negotiating');
    case 'confirmed': return orders.filter((o) => o.status === 'confirmed' || o.status === 'in_transit' || o.status === 'completed');
    case 'cancelled': return orders.filter((o) => o.status === 'cancelled');
    default:          return orders;
  }
}

export default function ProducerOrdersScreen({ navigation }: Props) {
  const { profile } = useAuth();
  const { refresh: refreshBadge } = useProducerOrders();

  const [orders, setOrders] = useState<ProducerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('pending');
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!profile) return;
    if (!quiet) setLoading(true);
    setError(null);
    try {
      const data = await orderService.listOrdersForProducer(profile.id);
      setOrders(data);
    } catch (err: any) {
      setError(err?.message ?? 'No se pudieron cargar los pedidos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  // Refresh on every screen focus (simulates real-time notification)
  useFocusEffect(useCallback(() => {
    load(true);
    refreshBadge();
  }, [load, refreshBadge]));

  function onRefresh() {
    setRefreshing(true);
    load(true);
  }

  async function handleConfirm(order: ProducerOrder) {
    if (!profile) return;
    Alert.alert(
      'Confirmar pedido',
      `¿Confirmás el pedido de ${order.buyer_name} por ${order.requested_quantity_kg} ${order.unit_of_measure ?? 'kg'} de ${order.product_name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            setActionId(order.id);
            try {
              await orderService.confirmOrder(order.id, profile.id);
              await load(true);
              refreshBadge();
            } catch (err: any) {
              Alert.alert('Error', err?.message ?? 'No se pudo confirmar el pedido.');
            } finally {
              setActionId(null);
            }
          },
        },
      ],
    );
  }

  async function handleReject(order: ProducerOrder) {
    if (!profile) return;
    Alert.alert(
      'Rechazar pedido',
      `¿Rechazás el pedido de ${order.buyer_name}? El stock de "${order.product_name}" se restaurará automáticamente.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Rechazar',
          style: 'destructive',
          onPress: async () => {
            setActionId(order.id);
            try {
              await orderService.rejectOrder(order.id, profile.id);
              await load(true);
              refreshBadge();
            } catch (err: any) {
              Alert.alert('Error', err?.message ?? 'No se pudo rechazar el pedido.');
            } finally {
              setActionId(null);
            }
          },
        },
      ],
    );
  }

  const visible = filterOrders(orders, filter);
  const pendingCount = orders.filter((o) => o.status === 'open').length;

  return (
    <RoleGuard allowedRoles={['producer']}>
      <AppShell
        navigation={navigation}
        title="Pedidos recibidos"
        subtitle={pendingCount > 0 ? `${pendingCount} pendiente${pendingCount > 1 ? 's' : ''} de respuesta` : undefined}
      >
        {/* Filter tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBar}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const count = f.key === 'pending'
              ? orders.filter((o) => o.status === 'open' || o.status === 'negotiating').length
              : undefined;
            return (
              <Pressable
                key={f.key}
                style={[styles.filterTab, active && styles.filterTabActive]}
                onPress={() => setFilter(f.key)}
              >
                <Text style={[styles.filterLabel, active && styles.filterLabelActive]}>
                  {f.label}
                </Text>
                {count != null && count > 0 ? (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{count}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            !loading && visible.length === 0 && !error && styles.contentCentered,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.olive} />
          }
        >
          {loading ? (
            <View style={styles.stateWrap}>
              <ActivityIndicator size="large" color={colors.olive} />
              <Text style={styles.stateText}>Cargando pedidos...</Text>
            </View>
          ) : null}

          {!loading && error ? (
            <View style={styles.stateWrap}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryBtn} onPress={() => load()}>
                <Text style={styles.retryBtnText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : null}

          {!loading && !error && visible.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>
                {filter === 'pending' ? 'Sin pedidos pendientes' : 'Sin pedidos aquí'}
              </Text>
              <Text style={styles.emptyBody}>
                {filter === 'pending'
                  ? 'Cuando un comprador solicite tu producto, aparecerá acá.'
                  : 'No hay pedidos en esta categoría.'}
              </Text>
            </View>
          ) : null}

          {!loading && !error
            ? visible.map((order) => {
                const isNew = order.status === 'open';
                const isActing = actionId === order.id;
                const orderColor = orderStatusColor(order.status);
                const payColor = paymentBadgeColor(order.payment_status);

                return (
                  <View key={order.id} style={[styles.card, isNew && styles.cardNew]}>
                    {/* NEW badge */}
                    {isNew ? (
                      <View style={styles.newBadgeRow}>
                        <View style={styles.newBadge}>
                          <Text style={styles.newBadgeText}>NUEVO</Text>
                        </View>
                        <Text style={styles.newBadgeDate}>
                          {new Date(order.created_at).toLocaleDateString('es-BO', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                          })}
                        </Text>
                      </View>
                    ) : null}

                    {/* Product + status */}
                    <View style={styles.cardHeader}>
                      <Text style={styles.productName} numberOfLines={2}>{order.product_name}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: orderColor.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: orderColor.text }]}>
                          {orderStatusLabel(order.status)}
                        </Text>
                      </View>
                    </View>

                    {/* Buyer */}
                    <View style={styles.buyerRow}>
                      <Text style={styles.buyerLabel}>Comprador</Text>
                      <Text style={styles.buyerName}>
                        {order.buyer_name}
                        {order.buyer_municipality ? ` · ${order.buyer_municipality}` : ''}
                      </Text>
                    </View>

                    {/* Details */}
                    <View style={styles.detailsBlock}>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Cantidad</Text>
                        <Text style={styles.detailValue}>
                          {order.requested_quantity_kg} {order.unit_of_measure ?? 'kg'}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Total</Text>
                        <Text style={styles.detailValue}>{formatBOB(order.total_amount)}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Pago</Text>
                        <View style={[styles.payBadge, { backgroundColor: payColor.bg }]}>
                          <Text style={[styles.payBadgeText, { color: payColor.text }]}>
                            {paymentStatusLabel(order.payment_status)}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Actions for open orders */}
                    {order.status === 'open' ? (
                      <View style={styles.actions}>
                        <Pressable
                          style={[styles.confirmBtn, isActing && styles.btnDisabled]}
                          onPress={() => handleConfirm(order)}
                          disabled={isActing}
                        >
                          <Text style={styles.confirmBtnText}>
                            {isActing ? 'Procesando...' : 'Confirmar'}
                          </Text>
                        </Pressable>
                        <Pressable
                          style={[styles.rejectBtn, isActing && styles.btnDisabled]}
                          onPress={() => handleReject(order)}
                          disabled={isActing}
                        >
                          <Text style={styles.rejectBtnText}>
                            {isActing ? '...' : 'Rechazar'}
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              })
            : null}
        </ScrollView>
      </AppShell>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  filterBar: {
    paddingHorizontal: sx(20),
    paddingVertical: sy(10),
    gap: sx(8),
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(6),
    paddingHorizontal: sx(14),
    paddingVertical: sy(8),
    borderRadius: 999,
    backgroundColor: colors.bgCard,
    borderWidth: 1.5,
    borderColor: colors.borderInput,
  },
  filterTabActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  filterLabel: {
    fontSize: sx(13),
    fontWeight: '600',
    color: colors.textMuted,
  },
  filterLabelActive: {
    color: colors.textOnDark,
    fontWeight: '700',
  },
  filterBadge: {
    backgroundColor: colors.error,
    borderRadius: 999,
    minWidth: sx(18),
    height: sy(18),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(4),
  },
  filterBadgeText: {
    fontSize: sx(10),
    fontWeight: '700',
    color: '#fff',
  },
  content: {
    padding: sx(20),
    paddingBottom: sy(40),
    gap: sy(14),
  },
  contentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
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
  emptyWrap: {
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
    padding: sx(16),
    gap: sy(10),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  cardNew: {
    borderWidth: 2,
    borderColor: colors.gold,
  },
  newBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(8),
  },
  newBadge: {
    backgroundColor: colors.gold,
    borderRadius: 6,
    paddingHorizontal: sx(8),
    paddingVertical: sy(3),
  },
  newBadgeText: {
    fontSize: sx(10),
    fontWeight: '700',
    color: colors.textDark,
    letterSpacing: 0.5,
  },
  newBadgeDate: {
    fontSize: sx(11),
    color: colors.textMuted,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: sx(8),
  },
  productName: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
    flex: 1,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: sx(10),
    paddingVertical: sy(4),
  },
  statusBadgeText: {
    fontSize: sx(11),
    fontWeight: '700',
  },
  buyerRow: {
    flexDirection: 'row',
    gap: sx(8),
    alignItems: 'center',
  },
  buyerLabel: {
    fontSize: sx(12),
    color: colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  buyerName: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
    flex: 1,
  },
  detailsBlock: {
    gap: sy(6),
    paddingTop: sy(4),
    borderTopWidth: 1,
    borderTopColor: colors.borderInput,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: sx(12),
  },
  detailLabel: {
    fontSize: sx(13),
    color: colors.textMuted,
    flex: 1,
  },
  detailValue: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
  },
  payBadge: {
    borderRadius: 999,
    paddingHorizontal: sx(10),
    paddingVertical: sy(3),
  },
  payBadgeText: {
    fontSize: sx(11),
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: sx(10),
    paddingTop: sy(4),
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: colors.olive,
    borderRadius: 12,
    paddingVertical: sy(12),
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    paddingVertical: sy(12),
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.error,
  },
  rejectBtnText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.error,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
