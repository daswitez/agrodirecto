import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { orderService } from '../../services/orderService';
import { supabase } from '../../lib/supabase';
import { isPreventa } from '../../utils/geo';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { CartItem } from '../../types/cart';

type Props = NativeStackScreenProps<RoleStackParamList, 'CartCheckout'>;

function formatBOB(amount: number) {
  return `BOB ${amount.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function SummaryRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, highlight && styles.summaryLabelHighlight]}>{label}</Text>
      <Text style={[styles.summaryValue, highlight && styles.summaryValueHighlight]}>{value}</Text>
    </View>
  );
}

async function validateStock(item: CartItem): Promise<{ ok: boolean; available: number }> {
  const { data, error } = await supabase
    .from('product_publications')
    .select('quantity_kg, status, deleted_at')
    .eq('id', item.id)
    .single();

  if (error || !data) return { ok: false, available: 0 };
  if (data.deleted_at || data.status !== 'published') return { ok: false, available: 0 };
  return { ok: data.quantity_kg >= item.quantity, available: data.quantity_kg };
}

/** Returns any existing pending_advance order IDs for the same buyer+publication combos. */
async function findDuplicateOrders(
  buyerId: string,
  publicationIds: string[],
): Promise<{ id: string; publication_id: string }[]> {
  const { data } = await supabase
    .from('orders')
    .select('id, publication_id')
    .eq('buyer_id', buyerId)
    .eq('payment_status', 'pending_advance')
    .in('publication_id', publicationIds);
  return (data ?? []) as { id: string; publication_id: string }[];
}

export default function CartCheckoutScreen({ navigation }: Props) {
  const { profile } = useAuth();
  const { items, groupedByProducer, total, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');

  const grandAdvance = round2(
    items.reduce((acc, item) => {
      const itemTotal = item.unit_price * item.quantity;
      return acc + (isPreventa(item.available_from) ? itemTotal * 0.4 : itemTotal);
    }, 0),
  );
  const grandBalance = round2(total - grandAdvance);

  async function handleConfirm() {
    if (!profile) return;
    setLoading(true);

    try {
      // 1. Validate stock
      setProgress('Validando stock disponible...');
      const stockChecks = await Promise.all(items.map(validateStock));
      const failures = items.filter((_, i) => !stockChecks[i].ok);

      if (failures.length > 0) {
        const names = failures.map((f) => `• ${f.product_name}`).join('\n');
        Alert.alert(
          'Stock insuficiente',
          `Los siguientes productos no tienen el stock solicitado:\n${names}\n\nVolvé al carrito para ajustar las cantidades.`,
        );
        return;
      }

      // 2. Check for duplicate active orders (prevent double-booking)
      setProgress('Verificando reservas existentes...');
      const duplicates = await findDuplicateOrders(
        profile.id,
        items.map((i) => i.id),
      );

      if (duplicates.length > 0) {
        const dupNames = items
          .filter((i) => duplicates.some((d) => d.publication_id === i.id))
          .map((i) => `• ${i.product_name}`)
          .join('\n');

        await new Promise<void>((resolve, reject) => {
          Alert.alert(
            'Reservas activas detectadas',
            `Ya tenés reservas pendientes para:\n${dupNames}\n\n¿Querés continuar y crear reservas adicionales?`,
            [
              { text: 'Cancelar', style: 'cancel', onPress: () => reject(new Error('cancelled')) },
              { text: 'Continuar igual', onPress: () => resolve() },
            ],
          );
        });
      }

      // 3. Create orders using the correct RPC per item type
      setProgress('Creando reservas...');

      for (const item of items) {
        const esPreventaItem = isPreventa(item.available_from);
        if (esPreventaItem) {
          await orderService.createPreventaReservation({
            publication: { id: item.id },
            requestedQuantityKg: item.quantity,
            buyerId: profile.id,
          });
        } else {
          await orderService.createDirectReservation({
            publication: { id: item.id },
            requestedQuantityKg: item.quantity,
            buyerId: profile.id,
          });
        }
      }

      // 4. Orders created — wait for producer confirmation before payment
      clearCart();
      Alert.alert(
        '¡Reservas creadas!',
        `${items.length} pedido${items.length > 1 ? 's' : ''} enviado${items.length > 1 ? 's' : ''} al productor. Cuando confirme la disponibilidad, podrás pagar desde "Mis pedidos".`,
        [{ text: 'Ver mis pedidos', onPress: () => navigation.navigate('MyReservations') }],
      );
    } catch (err: any) {
      if (err?.message !== 'cancelled') {
        Alert.alert('Error', err?.message ?? 'No se pudo procesar el pedido. Intentá de nuevo.');
      }
    } finally {
      setLoading(false);
      setProgress('');
    }
  }

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <AppShell navigation={navigation} title="Confirmar pedido">
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Demo banner */}
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>
              Pago simulado para demo — sin gateway real
            </Text>
          </View>

          {/* Items grouped by producer */}
          {groupedByProducer.map((group) => (
            <View key={group.producer_id} style={styles.card}>
              <Text style={styles.sectionTitle}>{group.producer_name}</Text>
              {group.items.map((item) => {
                const itemTotal = round2(item.unit_price * item.quantity);
                const esPreventaItem = isPreventa(item.available_from);
                const itemAdvance = esPreventaItem ? round2(itemTotal * 0.4) : itemTotal;
                return (
                  <View key={item.id} style={styles.itemBlock}>
                    <View style={styles.itemHeader}>
                      <Text style={styles.itemName}>{item.product_name}</Text>
                      <Text style={styles.itemTotal}>{formatBOB(itemTotal)}</Text>
                    </View>
                    <Text style={styles.itemDetail}>
                      {item.quantity} {item.unit_of_measure} × {formatBOB(item.unit_price)}
                    </Text>
                    <Text style={styles.itemAdvance}>
                      {esPreventaItem
                        ? `Seña 40%: ${formatBOB(itemAdvance)}`
                        : `Pago completo: ${formatBOB(itemAdvance)}`}
                    </Text>
                  </View>
                );
              })}
              <View style={styles.groupFooter}>
                <Text style={styles.groupSubtotalLabel}>Subtotal</Text>
                <Text style={styles.groupSubtotalValue}>{formatBOB(group.subtotal)}</Text>
              </View>
            </View>
          ))}

          {/* Payment summary */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Resumen de pago</Text>
            <SummaryRow
              label={`Total (${items.length} producto${items.length > 1 ? 's' : ''})`}
              value={formatBOB(total)}
            />
            <View style={styles.divider} />
            <SummaryRow
              label={grandBalance > 0 ? 'Pagar ahora (seña 40% preventa + directos)' : 'Pagar ahora (pago completo)'}
              value={formatBOB(grandAdvance)}
              highlight
            />
            {grandBalance > 0 ? (
              <SummaryRow label="Saldo pendiente (preventa)" value={formatBOB(grandBalance)} />
            ) : null}
          </View>

          {/* Flow notice */}
          <View style={styles.qrNotice}>
            <Text style={styles.qrNoticeTitle}>¿Cuándo pago?</Text>
            <Text style={styles.qrNoticeBody}>
              Primero el productor confirma la disponibilidad. Una vez confirmado, aparece el botón
              de pago en "Mis pedidos". Así evitás pagar por algo que no está disponible.
            </Text>
          </View>

          {/* CTA */}
          <Pressable
            style={[styles.ctaBtn, loading && styles.ctaBtnDisabled]}
            onPress={handleConfirm}
            disabled={loading}
          >
            <Text style={styles.ctaBtnText}>
              {loading
                ? progress || 'Procesando...'
                : `Enviar pedido${items.length > 1 ? 's' : ''} al productor`}
            </Text>
          </Pressable>

          <Text style={styles.footerNote}>
            Las reservas se crean al confirmar. El productor tiene que aprobarlas antes de que puedas pagar.
          </Text>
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
  demoBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingVertical: sy(10),
    paddingHorizontal: sx(16),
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
  },
  itemBlock: {
    gap: sy(3),
    paddingVertical: sy(4),
    borderLeftWidth: 2,
    borderLeftColor: colors.oliveLight,
    paddingLeft: sx(10),
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
    flex: 1,
  },
  itemTotal: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
  itemDetail: {
    fontSize: sx(12),
    color: colors.textMuted,
  },
  itemAdvance: {
    fontSize: sx(12),
    fontWeight: '600',
    color: colors.olive,
  },
  groupFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: sy(8),
    borderTopWidth: 1,
    borderTopColor: colors.borderInput,
  },
  groupSubtotalLabel: {
    fontSize: sx(13),
    color: colors.textMuted,
    fontWeight: '600',
  },
  groupSubtotalValue: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderInput,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: sx(12),
  },
  summaryLabel: {
    flex: 1,
    fontSize: sx(14),
    color: colors.textMuted,
    lineHeight: sy(20),
  },
  summaryLabelHighlight: {
    color: colors.textDark,
    fontWeight: '700',
  },
  summaryValue: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
  summaryValueHighlight: {
    fontSize: sx(16),
    color: colors.olive,
  },
  qrNotice: {
    backgroundColor: colors.oliveLight,
    borderRadius: 16,
    padding: sx(16),
    gap: sy(6),
  },
  qrNoticeTitle: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.olive,
  },
  qrNoticeBody: {
    fontSize: sx(13),
    color: colors.olive,
    lineHeight: sy(19),
    opacity: 0.85,
  },
  ctaBtn: {
    backgroundColor: colors.gold,
    borderRadius: 16,
    paddingVertical: sy(16),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  ctaBtnDisabled: {
    backgroundColor: colors.borderInput,
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaBtnText: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textDark,
  },
  footerNote: {
    fontSize: sx(11),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(16),
  },
});
