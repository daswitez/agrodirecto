import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Svg, { Path } from 'react-native-svg';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useCart } from '../../context/CartContext';
import { isPreventa } from '../../utils/geo';
import type { CartItem } from '../../types/cart';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';

type Props = NativeStackScreenProps<RoleStackParamList, 'Cart'>;

function formatBOB(amount: number) {
  return `BOB ${amount.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function TrashIcon({ color }: { color: string }) {
  return (
    <Svg width={sx(18)} height={sy(18)} viewBox="0 0 24 24" fill="none">
      <Path d="M3 6H21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M8 6V4H16V6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M19 6L18 20C18 20.5 17.5 21 17 21H7C6.5 21 6 20.5 6 20L5 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function CartItemRow({ item }: { item: CartItem }) {
  const { updateQuantity, removeItem } = useCart();
  const subtotal = item.unit_price * item.quantity;
  const overStock = item.quantity > item.stock;

  function confirmRemove() {
    Alert.alert(
      'Quitar producto',
      `¿Querés quitar "${item.product_name}" del carrito?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Quitar', style: 'destructive', onPress: () => removeItem(item.id) },
      ],
    );
  }

  return (
    <View style={styles.itemRow}>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.product_name}</Text>
        <Text style={styles.itemUnit}>
          {formatBOB(item.unit_price)} / {item.unit_of_measure}
        </Text>
        {overStock ? (
          <Text style={styles.stockError}>
            Stock disponible: {item.stock} {item.unit_of_measure}
          </Text>
        ) : (
          <Text style={styles.itemStock}>
            Disponible: {item.stock} {item.unit_of_measure}
          </Text>
        )}
      </View>

      <View style={styles.itemControls}>
        <View style={styles.qtyRow}>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => updateQuantity(item.id, item.quantity - 1)}
          >
            <Svg width={sx(16)} height={sy(16)} viewBox="0 0 24 24" fill="none">
              <Path d="M5 12H19" stroke={colors.olive} strokeWidth={2} strokeLinecap="round" />
            </Svg>
          </Pressable>

          <Text style={styles.qtyValue}>{item.quantity}</Text>

          <Pressable
            style={styles.qtyBtn}
            onPress={() => updateQuantity(item.id, item.quantity + 1)}
          >
            <Svg width={sx(16)} height={sy(16)} viewBox="0 0 24 24" fill="none">
              <Path d="M12 5V19M5 12H19" stroke={colors.olive} strokeWidth={2} strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>

        <View style={styles.itemBottom}>
          <Text style={[styles.itemSubtotal, overStock && styles.itemSubtotalError]}>
            {formatBOB(subtotal)}
          </Text>
          <Pressable onPress={confirmRemove} hitSlop={8}>
            <TrashIcon color={colors.error} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function CartScreen({ navigation }: Props) {
  const { groupedByProducer, items, total, clearCart } = useCart();

  const hasStockErrors = items.some((i) => i.quantity > i.stock);
  const isEmpty = items.length === 0;

  const payNow = Math.round(
    items.reduce((acc, i) => {
      const t = i.unit_price * i.quantity;
      return acc + (isPreventa(i.available_from) ? t * 0.4 : t);
    }, 0) * 100,
  ) / 100;

  const hasPreventa = items.some((i) => isPreventa(i.available_from));
  const allDirect   = items.length > 0 && !hasPreventa;

  function confirmClear() {
    Alert.alert(
      'Vaciar carrito',
      '¿Querés eliminar todos los productos del carrito?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Vaciar', style: 'destructive', onPress: clearCart },
      ],
    );
  }

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <AppShell
        navigation={navigation}
        title="Carrito"
        subtitle={isEmpty ? undefined : `${items.length} producto${items.length > 1 ? 's' : ''}`}
        rightSlot={
          !isEmpty ? (
            <Pressable onPress={confirmClear} hitSlop={8}>
              <Text style={styles.clearText}>Vaciar</Text>
            </Pressable>
          ) : undefined
        }
      >
        {isEmpty ? (
          <View style={styles.emptyWrap}>
            <Svg width={sx(64)} height={sy(64)} viewBox="0 0 24 24" fill="none">
              <Path d="M6 2L3 6V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V6L18 2H6Z"
                stroke={colors.textMuted} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M3 6H21" stroke={colors.textMuted} strokeWidth={1.5} strokeLinecap="round" />
              <Path d="M16 10C16 12.2 14.2 14 12 14C9.8 14 8 12.2 8 10"
                stroke={colors.textMuted} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
            <Text style={styles.emptyBody}>
              Agregá productos desde el marketplace para gestionar tu pedido aquí.
            </Text>
            <Pressable style={styles.browseBtn} onPress={() => navigation.navigate('Marketplace')}>
              <Text style={styles.browseBtnText}>Ir al Marketplace</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {hasStockErrors && (
              <View style={styles.stockWarnBanner}>
                <Text style={styles.stockWarnText}>
                  Algunos productos superan el stock disponible. Ajustá las cantidades antes de confirmar.
                </Text>
              </View>
            )}

            {groupedByProducer.map((group) => (
              <View key={group.producer_id} style={styles.producerSection}>
                <View style={styles.producerHeader}>
                  <Svg width={sx(14)} height={sy(14)} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 2C8.7 2 6 4.7 6 8C6 12.4 12 20 12 20S18 12.4 18 8C18 4.7 15.3 2 12 2Z"
                      stroke={colors.olive} strokeWidth={1.8} />
                    <Path d="M12 10C13.1 10 14 9.1 14 8C14 6.9 13.1 6 12 6C10.9 6 10 6.9 10 8C10 9.1 10.9 10 12 10Z"
                      stroke={colors.olive} strokeWidth={1.8} />
                  </Svg>
                  <Text style={styles.producerName}>{group.producer_name}</Text>
                </View>

                <View style={styles.card}>
                  {group.items.map((item, idx) => (
                    <React.Fragment key={item.id}>
                      {idx > 0 && <View style={styles.itemDivider} />}
                      <CartItemRow item={item} />
                    </React.Fragment>
                  ))}

                  <View style={styles.producerFooter}>
                    <Text style={styles.subtotalLabel}>Subtotal productor</Text>
                    <Text style={styles.subtotalValue}>{formatBOB(group.subtotal)}</Text>
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.totalCard}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total productos</Text>
                <Text style={styles.totalValue}>{formatBOB(total)}</Text>
              </View>
              {payNow < total && (
                <View style={styles.totalRow}>
                  <Text style={styles.payNowLabel}>Pagar ahora</Text>
                  <Text style={styles.payNowValue}>{formatBOB(payNow)}</Text>
                </View>
              )}
              <Text style={styles.totalNote}>
                {allDirect
                  ? 'Pago completo al confirmar. Se emitirá un QR de transferencia.'
                  : hasPreventa && payNow < total
                    ? 'Preventa: seña 40% ahora + saldo 60% al recibir. Directos: pago completo.'
                    : 'Se emitirá un QR de transferencia bancaria.'}
              </Text>
            </View>

            <Pressable
              style={[styles.ctaBtn, hasStockErrors && styles.ctaBtnDisabled]}
              onPress={() => navigation.navigate('CartCheckout')}
              disabled={hasStockErrors}
            >
              <Text style={styles.ctaBtnText}>
                {hasStockErrors ? 'Corregí las cantidades para continuar' : 'Confirmar pedido'}
              </Text>
            </Pressable>
          </ScrollView>
        )}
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
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: sx(32),
    gap: sy(16),
  },
  emptyTitle: {
    fontSize: sx(20),
    fontWeight: '700',
    color: colors.textDark,
  },
  emptyBody: {
    fontSize: sx(14),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(20),
  },
  browseBtn: {
    backgroundColor: colors.olive,
    borderRadius: 14,
    paddingVertical: sy(14),
    paddingHorizontal: sx(28),
    marginTop: sy(8),
  },
  browseBtnText: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  clearText: {
    fontSize: sx(13),
    fontWeight: '600',
    color: colors.error,
  },
  stockWarnBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: sx(14),
    borderWidth: 1.5,
    borderColor: '#F59E0B',
  },
  stockWarnText: {
    fontSize: sx(13),
    fontWeight: '600',
    color: '#92400E',
    lineHeight: sy(18),
  },
  producerSection: {
    gap: sy(8),
  },
  producerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(6),
    paddingHorizontal: sx(4),
  },
  producerName: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.olive,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: sx(16),
    gap: sy(12),
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemDivider: {
    height: 1,
    backgroundColor: colors.borderInput,
  },
  itemRow: {
    flexDirection: 'row',
    gap: sx(12),
    alignItems: 'flex-start',
  },
  itemInfo: {
    flex: 1,
    gap: sy(3),
  },
  itemName: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textDark,
  },
  itemUnit: {
    fontSize: sx(12),
    color: colors.textMuted,
  },
  itemStock: {
    fontSize: sx(11),
    color: colors.textMuted,
  },
  stockError: {
    fontSize: sx(11),
    color: colors.error,
    fontWeight: '600',
  },
  itemControls: {
    alignItems: 'flex-end',
    gap: sy(8),
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
    backgroundColor: colors.bgInput,
    borderRadius: 10,
    paddingHorizontal: sx(4),
    paddingVertical: sy(4),
  },
  qtyBtn: {
    width: sx(28),
    height: sy(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textDark,
    minWidth: sx(28),
    textAlign: 'center',
  },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
  },
  itemSubtotal: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
  itemSubtotalError: {
    color: colors.error,
  },
  producerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: sy(8),
    borderTopWidth: 1,
    borderTopColor: colors.borderInput,
  },
  subtotalLabel: {
    fontSize: sx(13),
    color: colors.textMuted,
    fontWeight: '600',
  },
  subtotalValue: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.olive,
  },
  totalCard: {
    backgroundColor: colors.olive,
    borderRadius: 20,
    padding: sx(18),
    gap: sy(8),
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: sx(14),
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  totalValue: {
    fontSize: sx(16),
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
  },
  payNowLabel: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  payNowValue: {
    fontSize: sx(20),
    fontWeight: '700',
    color: colors.gold,
  },
  totalNote: {
    fontSize: sx(11),
    color: colors.textSubtleOnDark,
    lineHeight: sy(16),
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
});
