import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Svg, { Path, Circle } from 'react-native-svg';
import RoleGuard from '../../components/auth/RoleGuard';
import { useCart } from '../../context/CartContext';
import { orderService } from '../../services/orderService';
import { buildQRPayload } from '../../utils/paymentRef';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';

type Props = NativeStackScreenProps<RoleStackParamList, 'QRPayment'>;

const QR_TTL_SECONDS = 15 * 60; // 15 minutes

function formatBOB(amount: number) {
  return `BOB ${amount.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function StatusBadge({ paid }: { paid: boolean }) {
  return (
    <View style={[styles.badge, paid ? styles.badgePaid : styles.badgePending]}>
      <View style={[styles.badgeDot, paid ? styles.badgeDotPaid : styles.badgeDotPending]} />
      <Text style={[styles.badgeText, paid ? styles.badgeTextPaid : styles.badgeTextPending]}>
        {paid ? 'Pago confirmado' : 'Pendiente de pago'}
      </Text>
    </View>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, mono && styles.infoValueMono]}>{value}</Text>
    </View>
  );
}

export default function QRPaymentScreen({ navigation, route }: Props) {
  const { preventaOrderIds, directOrderIds, advanceAmount, reference, productNames } = route.params;
  const { clearCart } = useCart();

  const allOrderIds = [...preventaOrderIds, ...directOrderIds];
  const isFullPayment = preventaOrderIds.length === 0;
  const isMixed = preventaOrderIds.length > 0 && directOrderIds.length > 0;

  const [paid, setPaid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QR_TTL_SECONDS);
  const [expired, setExpired] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const qrData = buildQRPayload(reference, advanceAmount, allOrderIds.length);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const handleSimulatePay = useCallback(async () => {
    if (expired) {
      Alert.alert('QR vencido', 'El código QR expiró. Volvé al carrito para generar uno nuevo.');
      return;
    }
    setLoading(true);
    try {
      await Promise.all([
        ...preventaOrderIds.map((id) => orderService.payAdvance(id)),
        ...directOrderIds.map((id) => orderService.payFull(id)),
      ]);
      if (timerRef.current) clearInterval(timerRef.current);
      setPaid(true);
      clearCart();
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'No se pudo confirmar el pago. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [preventaOrderIds, directOrderIds, expired, clearCart]);

  function handleGoToReservations() {
    navigation.navigate('MyReservations');
  }

  const urgentTime = secondsLeft <= 120 && !paid;

  return (
    <RoleGuard allowedRoles={['buyer']}>
      <View style={styles.screen}>
        <SafeAreaView style={styles.safeTop} edges={['top']}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.backBtn}>
              <Svg width={sx(22)} height={sy(22)} viewBox="0 0 24 24" fill="none">
                <Path d="M15 18L9 12L15 6" stroke={colors.textDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Pressable>
            <Text style={styles.headerTitle}>Pago QR</Text>
            <StatusBadge paid={paid} />
          </View>
        </SafeAreaView>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Bank card */}
          <LinearGradient
            colors={paid ? ['#166534', '#15803D'] : [colors.olive, '#4A5E1F']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bankCard}
          >
            <View style={styles.bankCardTop}>
              <View>
                <Text style={styles.bankName}>Banco Nacional Agrícola</Text>
                <Text style={styles.bankTagline}>SIMULADO · Solo para demo</Text>
              </View>
              <View style={styles.bankLogoWrap}>
                <Svg width={sx(28)} height={sy(28)} viewBox="0 0 24 24" fill="none">
                  <Path d="M3 21H21M4 18V9M8 18V9M12 18V9M16 18V9M20 18V9M2 9L12 3L22 9"
                    stroke="rgba(255,255,255,0.9)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>
            </View>

            <View style={styles.bankCardAmount}>
              <Text style={styles.amountLabel}>Monto a transferir</Text>
              <Text style={styles.amountValue}>{formatBOB(advanceAmount)}</Text>
              <Text style={styles.amountNote}>
              {isFullPayment
                ? `Pago completo · ${allOrderIds.length} orden${allOrderIds.length > 1 ? 'es' : ''}`
                : isMixed
                  ? `Seña preventa + directos · ${allOrderIds.length} orden${allOrderIds.length > 1 ? 'es' : ''}`
                  : `Seña 40% · ${allOrderIds.length} reserva${allOrderIds.length > 1 ? 's' : ''}`}
            </Text>
            </View>

            <View style={styles.bankCardBottom}>
              <View>
                <Text style={styles.refLabel}>Referencia</Text>
                <Text style={styles.refValue}>{reference}</Text>
              </View>
              {!paid && (
                <View style={[styles.timerWrap, urgentTime && styles.timerWrapUrgent]}>
                  <Text style={[styles.timerLabel, urgentTime && styles.timerLabelUrgent]}>
                    {expired ? 'VENCIDO' : formatCountdown(secondsLeft)}
                  </Text>
                </View>
              )}
              {paid && (
                <View style={styles.paidStamp}>
                  <Text style={styles.paidStampText}>PAGADO</Text>
                </View>
              )}
            </View>
          </LinearGradient>

          {/* QR Code */}
          {!paid && (
            <View style={styles.qrCard}>
              <Text style={styles.qrCardTitle}>Escaneá con tu app bancaria</Text>
              <View style={styles.qrWrap}>
                {expired ? (
                  <View style={styles.expiredOverlay}>
                    <Svg width={sx(36)} height={sy(36)} viewBox="0 0 24 24" fill="none">
                      <Circle cx={12} cy={12} r={9} stroke={colors.error} strokeWidth={1.8} />
                      <Path d="M12 8V12M12 16H12.01" stroke={colors.error} strokeWidth={2} strokeLinecap="round" />
                    </Svg>
                    <Text style={styles.expiredText}>QR vencido</Text>
                    <Text style={styles.expiredSub}>Volvé al carrito para generar uno nuevo</Text>
                  </View>
                ) : (
                  <>
                    <QRCode
                      value={qrData}
                      size={sx(200)}
                      color={colors.textDark}
                      backgroundColor="#ffffff"
                      quietZone={sx(12)}
                    />
                    {urgentTime && (
                      <View style={styles.urgentBanner}>
                        <Text style={styles.urgentText}>El QR vence pronto</Text>
                      </View>
                    )}
                  </>
                )}
              </View>

              <Text style={styles.qrInstructions}>
                Abrí tu app bancaria → Pagos → QR o transferencia y escaneá este código.
              </Text>
            </View>
          )}

          {/* Payment details */}
          <View style={styles.detailCard}>
            <Text style={styles.detailTitle}>Datos de transferencia</Text>
            <InfoRow label="Beneficiario" value="AGRODIRECTO SRL" />
            <InfoRow label="NIT" value="374-812903" />
            <InfoRow label="Banco" value="Banco Nacional Agrícola" />
            <InfoRow label="Nro. de cuenta" value="1001-2345678-901" mono />
            <InfoRow label="Moneda" value="BOB – Bolivianos" />
            <InfoRow label="Monto" value={formatBOB(advanceAmount)} />
            <InfoRow label="Glosa / referencia" value={reference} mono />
          </View>

          {/* Products list */}
          <View style={styles.detailCard}>
            <Text style={styles.detailTitle}>Productos reservados</Text>
            {productNames.map((name, i) => (
              <View key={i} style={styles.productRow}>
                <View style={styles.productDot} />
                <Text style={styles.productName}>{name}</Text>
              </View>
            ))}
          </View>

          {/* CTA */}
          {paid ? (
            <Pressable style={styles.doneBtn} onPress={handleGoToReservations}>
              <Text style={styles.doneBtnText}>Ver mis reservas</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                style={[styles.ctaBtn, (loading || expired) && styles.ctaBtnDisabled]}
                onPress={handleSimulatePay}
                disabled={loading || expired}
              >
                <Text style={styles.ctaBtnText}>
                  {loading ? 'Procesando...' : 'Ya realicé la transferencia (simulado)'}
                </Text>
              </Pressable>
              <Text style={styles.footerNote}>
                En producción, el banco confirmaría el pago automáticamente.{'\n'}
                Esto es una simulación sin cargo real.
              </Text>
            </>
          )}
        </ScrollView>

        <SafeAreaView edges={['bottom']} />
      </View>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgMain,
  },
  safeTop: {
    backgroundColor: colors.bgMain,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: sx(20),
    paddingVertical: sy(12),
    gap: sx(12),
  },
  backBtn: {
    width: sx(36),
    height: sy(36),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: 10,
  },
  headerTitle: {
    flex: 1,
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.textDark,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(5),
    paddingHorizontal: sx(10),
    paddingVertical: sy(5),
    borderRadius: 999,
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  badgePaid: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#16A34A',
  },
  badgeDot: {
    width: sx(7),
    height: sy(7),
    borderRadius: 999,
  },
  badgeDotPending: {
    backgroundColor: '#F59E0B',
  },
  badgeDotPaid: {
    backgroundColor: '#16A34A',
  },
  badgeText: {
    fontSize: sx(11),
    fontWeight: '700',
  },
  badgeTextPending: {
    color: '#92400E',
  },
  badgeTextPaid: {
    color: '#166534',
  },
  content: {
    padding: sx(20),
    paddingBottom: sy(48),
    gap: sy(16),
  },
  // Bank card
  bankCard: {
    borderRadius: 24,
    padding: sx(22),
    gap: sy(20),
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  bankCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bankName: {
    fontSize: sx(15),
    fontWeight: '700',
    color: 'rgba(255,255,255,0.95)',
  },
  bankTagline: {
    fontSize: sx(10),
    color: 'rgba(255,255,255,0.55)',
    marginTop: sy(2),
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  bankLogoWrap: {
    width: sx(44),
    height: sy(44),
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankCardAmount: {
    gap: sy(2),
  },
  amountLabel: {
    fontSize: sx(11),
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountValue: {
    fontSize: sx(28),
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  amountNote: {
    fontSize: sx(12),
    color: 'rgba(255,255,255,0.6)',
  },
  bankCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  refLabel: {
    fontSize: sx(10),
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  refValue: {
    fontSize: sx(14),
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.5,
    fontFamily: 'monospace',
  },
  timerWrap: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: sx(12),
    paddingVertical: sy(6),
  },
  timerWrapUrgent: {
    backgroundColor: 'rgba(220,38,38,0.25)',
  },
  timerLabel: {
    fontSize: sx(16),
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
    fontFamily: 'monospace',
  },
  timerLabelUrgent: {
    color: '#FCA5A5',
  },
  paidStamp: {
    borderWidth: 2,
    borderColor: '#86EFAC',
    borderRadius: 8,
    paddingHorizontal: sx(10),
    paddingVertical: sy(5),
  },
  paidStampText: {
    fontSize: sx(13),
    fontWeight: '700',
    color: '#86EFAC',
    letterSpacing: 2,
  },
  // QR card
  qrCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    padding: sx(20),
    alignItems: 'center',
    gap: sy(16),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  qrCardTitle: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
    textAlign: 'center',
  },
  qrWrap: {
    padding: sx(16),
    backgroundColor: '#ffffff',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    minWidth: sx(232),
    minHeight: sy(232),
  },
  expiredOverlay: {
    alignItems: 'center',
    gap: sy(10),
    padding: sx(20),
  },
  expiredText: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.error,
  },
  expiredSub: {
    fontSize: sx(12),
    color: colors.textMuted,
    textAlign: 'center',
  },
  urgentBanner: {
    marginTop: sy(8),
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    paddingHorizontal: sx(12),
    paddingVertical: sy(5),
  },
  urgentText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.error,
  },
  qrInstructions: {
    fontSize: sx(12),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(18),
    paddingHorizontal: sx(8),
  },
  // Details card
  detailCard: {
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
  detailTitle: {
    fontSize: sx(12),
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: sy(2),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: sx(12),
  },
  infoLabel: {
    fontSize: sx(13),
    color: colors.textMuted,
    flex: 1,
  },
  infoValue: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
    flex: 1.5,
    textAlign: 'right',
  },
  infoValueMono: {
    fontFamily: 'monospace',
    fontSize: sx(12),
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(8),
  },
  productDot: {
    width: sx(6),
    height: sy(6),
    borderRadius: 999,
    backgroundColor: colors.olive,
  },
  productName: {
    fontSize: sx(13),
    color: colors.textDark,
    fontWeight: '600',
  },
  // CTAs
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
  doneBtn: {
    backgroundColor: colors.olive,
    borderRadius: 16,
    paddingVertical: sy(16),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  doneBtnText: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  footerNote: {
    fontSize: sx(11),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(16),
  },
});
