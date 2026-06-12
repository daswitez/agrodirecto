import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/orderService';
import { formatAvailability, isPreventa } from '../../utils/geo';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';

type Props = NativeStackScreenProps<RoleStackParamList, 'PreventaCheckout'>;

/** Formatea monto en BOB con 2 decimales y separador de miles (es-BO). */
function formatBOB(amount: number): string {
  return `BOB ${amount.toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function AmountRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.amountRow}>
      <Text style={[styles.amountLabel, highlight && styles.amountLabelHighlight]}>{label}</Text>
      <Text style={[styles.amountValue, highlight && styles.amountValueHighlight]}>{value}</Text>
    </View>
  );
}

export default function PreventaCheckoutScreen({ navigation, route }: Props) {
  const { result } = route.params;
  const { profile } = useAuth();

  const [quantityStr, setQuantityStr] = useState('1');
  const [loading, setLoading] = useState(false);

  // Cantidad parseada (0 si inválida)
  const quantityNum = (() => {
    const parsed = Number(quantityStr.replace(',', '.'));
    return Number.isNaN(parsed) || parsed <= 0 ? 0 : parsed;
  })();

  // Cálculos en vivo
  const esPreventa  = isPreventa(result.available_from);
  const unitPrice   = result.unit_price ?? 0;
  const unitLabel   = result.unit_of_measure ?? 'kg';
  const total       = quantityNum > 0 ? round2(quantityNum * unitPrice) : 0;
  const advance     = esPreventa ? round2(total * 0.40) : total;
  const balance     = esPreventa ? round2(total - advance) : 0;
  const hasValidQty = quantityNum > 0 && quantityNum <= result.quantity_kg;

  async function handlePay() {
    if (!profile) return;

    if (quantityNum <= 0) {
      Alert.alert('Cantidad inválida', 'Ingresá una cantidad mayor a cero.');
      return;
    }
    if (quantityNum > result.quantity_kg) {
      Alert.alert('Stock insuficiente', `La cantidad máxima disponible es ${result.quantity_kg} ${unitLabel}.`);
      return;
    }

    setLoading(true);
    try {
      await orderService.createPreventaReservation({
        publication: result,
        requestedQuantityKg: quantityNum,
        buyerId: profile.id,
      });

      Alert.alert(
        '¡Reserva creada!',
        `Tu pedido de ${quantityNum} ${unitLabel} de ${result.product_name} fue enviado al productor. Cuando confirme la disponibilidad, podrás pagar desde "Mis pedidos".`,
        [{ text: 'Ver mis pedidos', onPress: () => navigation.navigate('MyReservations') }],
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'No se pudo procesar la reserva. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <AppShell navigation={navigation} title="Reservar con seña">
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Banner demo */}
            <View style={styles.demoBanner}>
              <Text style={styles.demoBannerText}>
                Pago simulado para demo — sin gateway real
              </Text>
            </View>

            {/* Producto */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Producto</Text>
              <Text style={styles.productName}>{result.product_name}</Text>
              {result.available_from ? (
                <Text style={styles.availText}>
                  {formatAvailability(result.available_from, result.available_until)}
                </Text>
              ) : null}
              <Text style={styles.stockText}>
                Stock disponible: {result.quantity_kg} {result.unit_of_measure ?? 'kg'}
              </Text>
              <Text style={styles.unitPriceText}>
                Precio por {unitLabel}: {formatBOB(unitPrice)}
              </Text>
            </View>

            {/* Cantidad */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Cantidad a reservar ({unitLabel})</Text>
              <TextInput
                style={styles.input}
                value={quantityStr}
                onChangeText={setQuantityStr}
                keyboardType="decimal-pad"
                placeholder="Ej: 100"
                placeholderTextColor={colors.textPlaceholder}
                returnKeyType="done"
                selectTextOnFocus
              />
              {quantityNum > result.quantity_kg && quantityNum > 0 ? (
                <Text style={styles.errorText}>
                  Máximo disponible: {result.quantity_kg} {unitLabel}
                </Text>
              ) : null}
            </View>

            {/* Resumen de pago */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Resumen de pago</Text>

              <AmountRow
                label={`Total (${quantityNum > 0 ? quantityNum : '—'} ${unitLabel} × ${formatBOB(unitPrice)})`}
                value={quantityNum > 0 ? formatBOB(total) : '—'}
              />

              <View style={styles.divider} />

              {esPreventa ? (
                <>
                  <AmountRow
                    label="Seña 40% (pagás ahora)"
                    value={quantityNum > 0 ? formatBOB(advance) : '—'}
                    highlight
                  />
                  <AmountRow
                    label="Saldo 60% (pagás cuando esté disponible)"
                    value={quantityNum > 0 ? formatBOB(balance) : '—'}
                  />
                </>
              ) : (
                <AmountRow
                  label="Pago completo (disponible ahora)"
                  value={quantityNum > 0 ? formatBOB(advance) : '—'}
                  highlight
                />
              )}
            </View>

            {/* Botón CTA */}
            <Pressable
              style={[
                styles.ctaBtn,
                (!hasValidQty || loading) && styles.ctaBtnDisabled,
              ]}
              onPress={handlePay}
              disabled={!hasValidQty || loading}
            >
              <Text style={styles.ctaBtnText}>
                {loading
                  ? 'Enviando reserva...'
                  : hasValidQty
                    ? 'Enviar pedido al productor'
                    : 'Ingresá una cantidad válida'}
              </Text>
            </Pressable>

            <Text style={styles.footerNote}>
              El productor tiene que confirmar la disponibilidad antes de que puedas pagar.
              El pago aparece en "Mis pedidos" una vez confirmado.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </AppShell>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    gap: sy(8),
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
  productName: {
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.textDark,
  },
  availText: {
    fontSize: sx(13),
    color: colors.success,
    fontWeight: '600',
  },
  stockText: {
    fontSize: sx(13),
    color: colors.textMuted,
  },
  unitPriceText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.olive,
  },
  input: {
    backgroundColor: colors.bgInput,
    borderRadius: 14,
    paddingHorizontal: sx(16),
    paddingVertical: sy(12),
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
    borderWidth: 1.5,
    borderColor: colors.borderInput,
  },
  errorText: {
    fontSize: sx(13),
    color: colors.error,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderInput,
    marginVertical: sy(4),
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: sx(12),
  },
  amountLabel: {
    flex: 1,
    fontSize: sx(14),
    color: colors.textMuted,
    lineHeight: sy(20),
  },
  amountLabelHighlight: {
    color: colors.textDark,
    fontWeight: '700',
  },
  amountValue: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
  amountValueHighlight: {
    fontSize: sx(16),
    color: colors.olive,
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
