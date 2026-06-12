import React from 'react';
import {
  Alert,
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import { ROLE_LABEL } from '../../utils/roles';
import RoleIcon from '../../components/common/RoleIcon';
import type { Profile as ProfileType } from '../../types/auth';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import { formatCoordinates } from '../../utils/geo';
import { getProfileCompletion } from '../../utils/profileCompletion';
import AppShell from '../../components/layout/AppShell';

function initials(name: string): string {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: 'numeric', month: 'long', year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function ProgressRing({ percentage, size }: { percentage: number; size: number }) {
  const sw = sx(3.5);
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (percentage / 100) * c;
  const center = size / 2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <SvgCircle cx={center} cy={center} r={r} stroke={colors.bgInput} strokeWidth={sw} fill="none" />
        <SvgCircle
          cx={center} cy={center} r={r}
          stroke={colors.olive} strokeWidth={sw} fill="none"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={offset}
          strokeLinecap="round" rotation={-90} origin={`${center}, ${center}`}
        />
      </Svg>
      <Text style={{ fontSize: sx(13), fontWeight: '800', color: colors.olive }}>{percentage}%</Text>
    </View>
  );
}

function CardTitle({ title }: { title: string }) {
  return (
    <View style={styles.cardTitleWrap}>
      <View style={styles.cardTitleBar} />
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  );
}

type Props = NativeStackScreenProps<RoleStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { profile, logout } = useAuth();

  const name = profile?.full_name ?? '';
  const role = profile?.role ?? 'producer';
  const completion = getProfileCompletion(profile);

  function handleLogout() {
    Alert.alert(
      'Cerrar sesión',
      '¿Querés salir de AgroDirecto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir', style: 'destructive', onPress: logout },
      ]
    );
  }

  return (
    <AppShell
      navigation={navigation}
      title="Mi perfil"
      subtitle="Resumen de identidad y operación"
      rightSlot={
        <Pressable style={styles.editBtn} onPress={() => navigation.navigate('EditProfile')}>
          <Text style={styles.editBtnText}>Editar</Text>
        </Pressable>
      }
    >
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(name) || '?'}</Text>
          </View>
          <Text style={styles.headerName}>{name || '—'}</Text>
          <View style={styles.roleBadge}>
            <RoleIcon role={role} size={sx(14)} color={colors.textOnDark} />
            <Text style={styles.roleBadgeText}>{ROLE_LABEL[role]}</Text>
          </View>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <ProgressRing percentage={completion.percentage} size={sx(58)} />
            <View style={styles.progressHeaderText}>
              <Text style={styles.progressTitle}>Completitud</Text>
              <Text style={styles.progressValue}>{completion.completed} de {completion.total}</Text>
              <Text style={styles.progressMeta}>campos clave completos</Text>
            </View>
          </View>
          {completion.missing.length > 0 && (
            <Text style={styles.progressMissing}>
              Falta: {completion.missing.slice(0, 4).join(' · ')}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <CardTitle title="Información personal" />
          <DataRow label="Nombre completo" value={profile?.full_name ?? '—'} />
          <Divider />
          <DataRow label="Correo electrónico" value={profile?.email ?? '—'} />
          <Divider />
          <DataRow label="Teléfono" value={profile?.phone ?? 'No registrado'} />
          <Divider />
          <DataRow label="Rol" value={ROLE_LABEL[role]} />
          <Divider />
          <DataRow
            label="Miembro desde"
            value={profile?.created_at ? formatDate(profile.created_at) : '—'}
          />
        </View>

        <View style={styles.card}>
          <CardTitle title="Identidad geográfica" />
          <DataRow label="Departamento" value={profile?.department ?? 'No registrado'} />
          <Divider />
          <DataRow label="Provincia" value={profile?.province ?? 'No registrado'} />
          <Divider />
          <DataRow label="Municipio" value={profile?.municipality ?? 'No registrado'} />
          {role === 'producer' && (
            <>
              <Divider />
              <DataRow label="Comunidad / zona" value={profile?.community ?? 'No registrado'} />
              <Divider />
              <DataRow label="Predio" value={profile?.farm_name ?? 'No registrado'} />
              <Divider />
              <DataRow
                label="Coordenadas"
                value={formatCoordinates({ latitude: profile?.latitude ?? undefined, longitude: profile?.longitude ?? undefined })}
              />
            </>
          )}
        </View>

        <View style={styles.card}>
          <CardTitle title="Perfil por rol" />
          <RoleSpecificContent profile={profile} />
        </View>

        <Pressable style={styles.logoutCard} onPress={handleLogout}>
          <Text style={styles.logoutTitle}>Cerrar sesión</Text>
          <Text style={styles.logoutBody}>Salí de tu cuenta desde perfil, no desde la navegación global.</Text>
        </Pressable>

        <Text style={styles.version}>AgroDirecto · Sprint 0</Text>
      </ScrollView>
    </AppShell>
  );
}

function RoleSpecificContent({ profile }: { profile: ProfileType | null }) {
  if (!profile) return <DataRow label="Estado" value="Sin perfil cargado" />;

  if (profile.role === 'producer') {
    return (
      <>
        <DataRow label="Rubro productivo" value={profile.production_type ?? 'No registrado'} />
        <Divider />
        <DataRow label="Superficie cultivada" value={formatNumber(profile.cultivated_area_ha, 'ha')} />
        <Divider />
        <DataRow label="Capacidad estimada" value={formatNumber(profile.estimated_capacity_kg, 'kg')} />
        <Divider />
        <DataRow label="Ventana de cosecha" value={formatRange(profile.harvest_window_start, profile.harvest_window_end)} />
      </>
    );
  }

  if (profile.role === 'buyer') {
    return (
      <>
        <DataRow label="Empresa" value={profile.company_name ?? 'No registrado'} />
        <Divider />
        <DataRow label="Tipo de comprador" value={profile.buyer_type ?? 'No registrado'} />
        <Divider />
        <DataRow label="Demanda mensual" value={formatNumber(profile.monthly_demand_kg, 'kg')} />
        <Divider />
        <DataRow label="Cobertura" value={profile.coverage_area ?? 'No registrado'} />
      </>
    );
  }

  return (
    <>
      <DataRow label="Empresa" value={profile.company_name ?? 'No registrado'} />
      <Divider />
      <DataRow label="Tamaño de flota" value={formatNumber(profile.fleet_size)} />
      <Divider />
      <DataRow label="Capacidad" value={formatNumber(profile.capacity_kg, 'kg')} />
      <Divider />
      <DataRow label="Cobertura" value={profile.coverage_area ?? 'No registrado'} />
      <Divider />
      <DataRow label="Cadena de frío" value={profile.cold_chain ? 'Sí' : 'No'} />
    </>
  );
}

function formatNumber(value?: number | null, suffix?: string) {
  if (typeof value !== 'number') return 'No registrado';
  return suffix ? `${value} ${suffix}` : String(value);
}

function formatRange(start?: string | null, end?: string | null) {
  if (!start && !end) return 'No registrada';
  if (start && end) return `${start} → ${end}`;
  return start ?? end ?? 'No registrada';
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  editBtn: {
    minWidth: sx(56),
    minHeight: sx(40),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(8),
  },
  editBtnText: {
    fontSize: sx(14),
    color: colors.olive,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    alignItems: 'center',
    gap: sy(10),
    paddingVertical: sy(24),
    paddingHorizontal: sx(20),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  avatar: {
    width: sx(80),
    height: sx(80),
    borderRadius: sx(40),
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: sx(28),
    fontWeight: '700',
    color: colors.textDark,
  },
  headerName: {
    fontSize: sx(22),
    fontWeight: '700',
    color: colors.textDark,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(6),
    backgroundColor: colors.olive,
    borderRadius: 10,
    paddingHorizontal: sx(14),
    paddingVertical: sy(6),
  },
  roleBadgeText: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: sx(20),
    paddingTop: sy(20),
    paddingBottom: sy(48),
    gap: sy(16),
  },
  progressCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    padding: sx(20),
    gap: sy(12),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(14),
  },
  progressHeaderText: {
    flex: 1,
    gap: sy(2),
  },
  progressTitle: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.olive,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  progressValue: {
    fontSize: sx(20),
    fontWeight: '700',
    color: colors.textDark,
  },
  progressMeta: {
    fontSize: sx(13),
    color: colors.textMuted,
  },
  progressMissing: {
    fontSize: sx(12),
    lineHeight: sy(18),
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    paddingHorizontal: sx(20),
    paddingVertical: sy(8),
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
    paddingVertical: sy(14),
  },
  cardTitleBar: {
    width: sx(3),
    height: sy(16),
    borderRadius: 2,
    backgroundColor: colors.olive,
  },
  cardTitle: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.olive,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  row: {
    paddingVertical: sy(14),
    gap: sy(4),
  },
  rowLabel: {
    fontSize: sx(12),
    color: colors.textMuted,
    fontWeight: '600',
  },
  rowValue: {
    fontSize: sx(15),
    color: colors.textDark,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#E8E2D4',
  },
  logoutCard: {
    backgroundColor: '#FFF1F1',
    borderRadius: 20,
    paddingHorizontal: sx(20),
    paddingVertical: sy(18),
    gap: sy(6),
    shadowColor: '#DC2626',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  logoutTitle: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.error,
  },
  logoutBody: {
    fontSize: sx(13),
    lineHeight: sy(18),
    color: '#8F3A3A',
  },
  version: {
    fontSize: sx(12),
    color: colors.textMuted,
    textAlign: 'center',
  },
});
