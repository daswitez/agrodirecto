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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { orderService, paymentStatusLabel } from '../../services/orderService';
import { formatAvailability } from '../../utils/geo';
import { generatePaymentRef } from '../../utils/paymentRef';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { OrderStatus, PaymentStatus, PreventaOrder } from '../../types/auth';

type Props = NativeStackScreenProps<RoleStackParamList, 'MyReservations'>;

function formatBOB(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return `BOB ${amount.toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function paymentBadgeBg(status: PaymentStatus): string {
  switch (status) {
    case 'pending_advance': return '#FEF3C7';
    case 'advance_paid':    return colors.oliveLight;
    case 'balance_due':     return '#FEF3C7';
    case 'completed':       return '#DCFCE7';
    case 'cancelled':       return '#FEE2E2';
    default:                return colors.oliveLight;
  }
}

function paymentBadgeFg(status: PaymentStatus): string {
  switch (status) {
    case 'pending_advance': return '#92400E';
    case 'advance_paid':    return colors.olive;
    case 'balance_due':     return '#92400E';
    case 'completed':       return '#166534';
    case 'cancelled':       return colors.error;
    default:                return colors.olive;
  }
}

function orderStatusInfo(
  status: OrderStatus,
  paymentStatus: PaymentStatus,
): { label: string; bg: string; fg: string } {
  if (status === 'confirmed') {
    if (paymentStatus === 'pending_advance') {
      return { label: 'Confirmado · Listo para pagar', bg: '#E0F2FE', fg: '#0369A1' };
    }
    if (paymentStatus === 'balance_due') {
      return { label: 'Seña pagada · Saldo pendiente', bg: colors.oliveLight, fg: colors.olive };
    }
    if (paymentStatus === 'completed') {
      return { label: 'Confirmado · Pagado completo', bg: '#DCFCE7', fg: '#166534' };
    }
    return { label: 'Confirmado por productor', bg: '#DCFCE7', fg: '#166534' };
  }
  switch (status) {
    case 'open':        return { label: 'Esperando confirmación del productor', bg: '#FEF3C7', fg: '#92400E' };
    case 'cancelled':   return { label: 'Rechazado por productor', bg: '#FEE2E2', fg: '#991B1B' };
    case 'negotiating': return { label: 'En negociación', bg: colors.oliveLight, fg: colors.olive };
    case 'in_transit':  return { label: 'En camino', bg: colors.oliveLight, fg: colors.olive };
    case 'completed':   return { label: 'Completado', bg: '#DCFCE7', fg: '#166534' };
    default:            return { label: status, bg: colors.oliveLight, fg: colors.olive };
  }
}

export default function MyReservationsScreen({ navigation }: Props) {
  const { profile } = useAuth();

  const [orders, setOrders] = useState<PreventaOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  function handlePayNow(order: PreventaOrder) {
    const reference = generatePaymentRef();
    const advanceAmount = order.is_preventa
      ? (order.advance_amount ?? 0)
      : (order.total_amount ?? 0);
    navigation.navigate('QRPayment', {
      preventaOrderIds: order.is_preventa ? [order.id] : [],
      directOrderIds:   order.is_preventa ? [] : [order.id],
      advanceAmount,
      reference,
      productNames: [order.product_name ?? 'Producto'],
    });
  }

  const load = useCallback(async (quiet = false) => {
    if (!profile) return;
    if (!quiet) setLoading(true);
    setError(null);
    try {
      const data = await orderService.listMyReservations(profile.id);
      setOrders(data);
    } catch (err: any) {
      setError(err?.message ?? 'No se pudieron cargar los pedidos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  function onRefresh() {
    setRefreshing(true);
    load(true);
  }

  async function handlePayBalance(order: PreventaOrder) {
    Alert.alert(
      'Pagar saldo (simulado)',
      `¿Confirmás el pago del saldo de ${formatBOB(order.balance_amount)}? Esto es una simulación — no se realizará ningún cargo real.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar (simulado)',
          onPress: async () => {
            setPayingId(order.id);
            try {
              await orderService.payBalance(order.id);
              await load(true);
            } catch (err: any) {
              Alert.alert('Error', err?.message ?? 'No se pudo registrar el pago.');
            } finally {
              setPayingId(null);
            }
          },
        },
      ],
    );
  }

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <AppShell
        navigation={navigation}
        title="Mis pedidos"
        subtitle={orders.length > 0 ? `${orders.length} pedido${orders.length > 1 ? 's' : ''}` : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            !loading && orders.length === 0 && !error && styles.contentCentered,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.olive} />
          }
        >
          {/* Demo banner */}
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>Pagos simulados — solo para demo</Text>
          </View>

          {loading ? (
            <View style={styles.stateWrap}>
              <ActivityIndicator size="large" color={colors.olive} />
              <Text style={styles.stateText}>Cargando tus pedidos...</Text>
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

          {!loading && !error && orders.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Sin pedidos aún</Text>
              <Text style={styles.emptyBody}>
                Cuando compres un producto, tus pedidos aparecerán acá.
              </Text>
              <Pressable
                style={styles.goMarketBtn}
                onPress={() => navigation.navigate('Marketplace')}
              >
                <Text style={styles.goMarketBtnText}>Explorar productos</Text>
              </Pressable>
            </View>
          ) : null}

          {!loading && !error && orders.length > 0
            ? orders.map((order) => {
                const isPreventa = order.is_preventa;
                const orderInfo = orderStatusInfo(order.status, order.payment_status);

                return (
                  <View key={order.id} style={styles.card}>
                    {/* Header: product name + payment badge */}
                    <View style={styles.cardHeader}>
                      <View style={styles.titleRow}>
                        <Text style={styles.productName} numberOfLines={2}>
                          {order.product_name ?? 'Producto'}
                        </Text>
                        {/* Tipo de compra */}
                        <View style={[styles.typeBadge, isPreventa ? styles.typeBadgePreventa : styles.typeBadgeDirect]}>
                          <Text style={[styles.typeBadgeText, isPreventa ? styles.typeBadgeTextPreventa : styles.typeBadgeTextDirect]}>
                            {isPreventa ? 'Preventa' : 'Directo'}
                          </Text>
                        </View>
                      </View>
                      {/* Payment status */}
                      <View style={[styles.payBadge, { backgroundColor: paymentBadgeBg(order.payment_status) }]}>
                        <Text style={[styles.payBadgeText, { color: paymentBadgeFg(order.payment_status) }]}>
                          {paymentStatusLabel(order.payment_status)}
                        </Text>
                      </View>
                    </View>

                    {/* Producer confirmation status */}
                    <View style={[styles.orderStatusRow, { backgroundColor: orderInfo.bg }]}>
                      <Text style={[styles.orderStatusText, { color: orderInfo.fg }]}>
                        {orderInfo.label}
                      </Text>
                    </View>

                    {/* Availability (preventa only) */}
                    {isPreventa && order.available_from ? (
                      <Text style={styles.availText}>
                        {formatAvailability(order.available_from)}
                      </Text>
                    ) : null}

                    {/* Amounts block */}
                    <View style={styles.amountsBlock}>
                      <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Cantidad</Text>
                        <Text style={styles.amountValue}>
                          {order.requested_quantity_kg} {order.unit_of_measure ?? 'kg'}
                        </Text>
                      </View>
                      <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Total</Text>
                        <Text style={styles.amountValue}>{formatBOB(order.total_amount)}</Text>
                      </View>

                      {/* For preventa: show advance/balance split */}
                      {isPreventa ? (
                        <>
                          <View style={styles.divider} />
                          <View style={styles.amountRow}>
                            <Text style={styles.amountLabel}>Seña (40%)</Text>
                            <Text style={[styles.amountValue, styles.advanceValue]}>
                              {formatBOB(order.advance_amount)}
                            </Text>
                          </View>
                          <View style={styles.amountRow}>
                            <Text style={styles.amountLabel}>Saldo (60%)</Text>
                            <Text style={styles.amountValue}>{formatBOB(order.balance_amount)}</Text>
                          </View>
                        </>
                      ) : (
                        <>
                          <View style={styles.divider} />
                          <View style={styles.amountRow}>
                            <Text style={styles.amountLabel}>Tipo de pago</Text>
                            <Text style={[styles.amountValue, { color: colors.olive }]}>Pago completo</Text>
                          </View>
                        </>
                      )}
                    </View>

                    {/* Timestamps */}
                    {order.advance_paid_at ? (
                      <Text style={styles.timestampText}>
                        {isPreventa ? 'Seña pagada' : 'Pago realizado'}: {new Date(order.advance_paid_at).toLocaleDateString('es-BO')}
                      </Text>
                    ) : null}
                    {isPreventa && order.balance_paid_at ? (
                      <Text style={styles.timestampText}>
                        Saldo pagado: {new Date(order.balance_paid_at).toLocaleDateString('es-BO')}
                      </Text>
                    ) : null}

                    {/* Pay now — advance or full — only when producer confirmed */}
                    {order.status === 'confirmed' && order.payment_status === 'pending_advance' ? (
                      <Pressable
                        style={[styles.payNowBtn, payingId === order.id && styles.payBalanceBtnDisabled]}
                        onPress={() => handlePayNow(order)}
                        disabled={payingId === order.id}
                      >
                        <Text style={styles.payNowBtnText}>
                          {isPreventa
                            ? `Pagar seña ${formatBOB(order.advance_amount)} (simulado)`
                            : `Pagar ${formatBOB(order.total_amount)} (simulado)`}
                        </Text>
                      </Pressable>
                    ) : null}

                    {/* Pay balance — preventa only, confirmed, balance due */}
                    {isPreventa && order.status === 'confirmed' && order.payment_status === 'balance_due' ? (
                      <Pressable
                        style={[styles.payBalanceBtn, payingId === order.id && styles.payBalanceBtnDisabled]}
                        onPress={() => handlePayBalance(order)}
                        disabled={payingId === order.id}
                      >
                        <Text style={styles.payBalanceBtnText}>
                          {payingId === order.id
                            ? 'Procesando...'
                            : `Pagar saldo ${formatBOB(order.balance_amount)} (simulado)`}
                        </Text>
                      </Pressable>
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
  content: {
    padding: sx(20),
    paddingBottom: sy(40),
    gap: sy(14),
  },
  contentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  demoBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingVertical: sy(8),
    paddingHorizontal: sx(14),
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    alignItems: 'center',
  },
  demoBannerText: {
    fontSize: sx(12),
    fontWeight: '700',
    color: '#92400E',
    textAlign: 'center',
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
    gap: sy(12),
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
  goMarketBtn: {
    marginTop: sy(8),
    paddingHorizontal: sx(24),
    paddingVertical: sy(12),
    borderRadius: 14,
    backgroundColor: colors.olive,
  },
  goMarketBtnText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textOnDark,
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
  cardHeader: {
    gap: sy(6),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: sx(8),
  },
  productName: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
    flex: 1,
  },
  typeBadge: {
    borderRadius: 8,
    paddingHorizontal: sx(8),
    paddingVertical: sy(3),
  },
  typeBadgePreventa: {
    backgroundColor: '#EDE9FE',
  },
  typeBadgeDirect: {
    backgroundColor: colors.oliveLight,
  },
  typeBadgeText: {
    fontSize: sx(10),
    fontWeight: '700',
  },
  typeBadgeTextPreventa: {
    color: '#5B21B6',
  },
  typeBadgeTextDirect: {
    color: colors.olive,
  },
  payBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: sx(12),
    paddingVertical: sy(5),
  },
  payBadgeText: {
    fontSize: sx(12),
    fontWeight: '700',
  },
  orderStatusRow: {
    borderRadius: 10,
    paddingHorizontal: sx(12),
    paddingVertical: sy(7),
  },
  orderStatusText: {
    fontSize: sx(12),
    fontWeight: '700',
    textAlign: 'center',
  },
  availText: {
    fontSize: sx(13),
    color: colors.success,
    fontWeight: '600',
  },
  amountsBlock: {
    gap: sy(6),
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: sx(12),
  },
  amountLabel: {
    fontSize: sx(13),
    color: colors.textMuted,
    flex: 1,
  },
  amountValue: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
  },
  advanceValue: {
    color: colors.olive,
    fontSize: sx(14),
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderInput,
    marginVertical: sy(2),
  },
  timestampText: {
    fontSize: sx(12),
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  payNowBtn: {
    backgroundColor: colors.olive,
    borderRadius: 14,
    paddingVertical: sy(13),
    alignItems: 'center',
    marginTop: sy(4),
  },
  payNowBtnText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  payBalanceBtn: {
    backgroundColor: colors.gold,
    borderRadius: 14,
    paddingVertical: sy(13),
    alignItems: 'center',
    marginTop: sy(4),
  },
  payBalanceBtnDisabled: {
    backgroundColor: colors.borderInput,
  },
  payBalanceBtnText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
});
