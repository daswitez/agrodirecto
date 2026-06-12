import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import { ROLE_LABEL } from '../../utils/roles';
import RoleIcon from '../../components/common/RoleIcon';
import ActivityIcon, { type ActivityIconName } from '../../components/common/ActivityIcon';
import type { UserRole } from '../../types/auth';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import AppShell from '../layout/AppShell';

type ProgressCardProps = {
  title: string;
  body: string;
  progressLabel?: string;
  progressPercentage?: number;
  missingItems?: string[];
  actionLabel: string;
  onPress: () => void;
};

type Props = {
  role: UserRole;
  navigation: NativeStackNavigationProp<RoleStackParamList, 'Home'>;
  title: string;
  subtitle: string;
  primaryLabel: string;
  activity: { title: string; description: string; icon: ActivityIconName }[];
  showPrimaryAction?: boolean;
  primaryActionEnabled?: boolean;
  primaryActionHelper?: string;
  onPrimaryAction?: () => void;
  progressCard?: ProgressCardProps;
  showHeroCard?: boolean;
};

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function Chevron({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M9 6L15 12L9 18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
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
        <SvgCircle
          cx={center} cy={center} r={r}
          stroke={colors.bgInput} strokeWidth={sw} fill="none"
        />
        <SvgCircle
          cx={center} cy={center} r={r}
          stroke={colors.olive} strokeWidth={sw} fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${center}, ${center}`}
        />
      </Svg>
      <Text style={ringLabel}>{percentage}%</Text>
    </View>
  );
}

const ringLabel: object = {
  fontSize: sx(13),
  fontWeight: '800',
  color: colors.olive,
};

export default function RoleHomeLayout({
  role,
  navigation,
  title,
  subtitle,
  primaryLabel,
  activity,
  showPrimaryAction = true,
  primaryActionEnabled = true,
  primaryActionHelper,
  onPrimaryAction,
  progressCard,
  showHeroCard = true,
}: Props) {
  const { profile } = useAuth();

  const name = profile?.full_name ?? '';
  const firstName = name.split(' ')[0] || '—';

  const showPrimaryButton = showPrimaryAction && (primaryActionEnabled || !progressCard);

  return (
    <AppShell
      navigation={navigation}
      title={`${greeting()}, ${firstName}`}
      subtitle={title}
      rightSlot={
        <Pressable style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.avatarText}>{initials(name) || '?'}</Text>
        </Pressable>
      }
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {showHeroCard ? (
          <View style={styles.roleCard}>
            <View style={styles.roleBadge}>
              <RoleIcon role={role} size={sx(18)} color={colors.textOnDark} />
              <Text style={styles.roleBadgeText}>{ROLE_LABEL[role]}</Text>
            </View>
            <Text style={styles.roleEmail}>{profile?.email}</Text>
            <Text style={styles.heroTitle}>{title}</Text>
            <Text style={styles.heroSubtitle}>{subtitle}</Text>
          </View>
        ) : null}

        {progressCard ? (
          <Pressable style={styles.progressCard} onPress={progressCard.onPress}>
            <View style={styles.progressCardHeader}>
              {progressCard.progressPercentage != null ? (
                <ProgressRing percentage={progressCard.progressPercentage} size={sx(58)} />
              ) : null}
              <View style={styles.progressCardHeaderText}>
                <Text style={styles.progressCardEyebrow}>Perfil en progreso</Text>
                <Text style={styles.progressCardTitle}>{progressCard.title}</Text>
              </View>
            </View>

            {progressCard.missingItems?.length ? (
              <View style={styles.missingList}>
                {progressCard.missingItems.map((item) => (
                  <View key={item} style={styles.missingItem}>
                    <View style={styles.missingDot} />
                    <Text style={styles.missingText}>{item}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.progressCardCta}>
              <Text style={styles.progressCardCtaText}>{progressCard.actionLabel}</Text>
              <Chevron size={sx(16)} color={colors.textOnDark} />
            </View>
          </Pressable>
        ) : null}

        {showPrimaryButton ? (
          <View style={styles.actionsRow}>
            <Pressable
              style={[styles.primaryAction, !primaryActionEnabled && styles.primaryActionDisabled]}
              onPress={onPrimaryAction ?? (() => Alert.alert('Próximamente', primaryLabel))}
            >
              <View style={styles.primaryActionInner}>
                <RoleIcon role={role} size={sx(18)} color={colors.textDark} />
                <Text style={styles.primaryActionText}>{primaryLabel}</Text>
              </View>
            </Pressable>
            {primaryActionHelper ? (
              <Text style={styles.primaryActionHelper}>{primaryActionHelper}</Text>
            ) : null}
          </View>
        ) : primaryActionHelper ? (
          <View style={styles.helperBanner}>
            <Text style={styles.helperBannerText}>{primaryActionHelper}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Actividad sugerida</Text>

        {activity.map((item) => (
          <View key={item.title} style={styles.activityItem}>
            <View style={styles.activityIconWrap}>
              <ActivityIcon name={item.icon} size={sx(18)} color={colors.olive} />
            </View>
            <View style={styles.activityText}>
              <Text style={styles.activityTitle}>{item.title}</Text>
              <Text style={styles.activitySub}>{item.description}</Text>
            </View>
            <View style={styles.activityChevron}>
              <Chevron size={sx(18)} color={colors.textMuted} />
            </View>
          </View>
        ))}
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: sx(20),
    paddingTop: sy(4),
    paddingBottom: sy(40),
    gap: sy(16),
  },
  avatar: {
    width: sx(46),
    height: sx(46),
    borderRadius: sx(23),
    backgroundColor: colors.oliveLight,
    borderWidth: 1.5,
    borderColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.olive,
  },
  roleCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    padding: sx(20),
    gap: sy(10),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(8),
    backgroundColor: colors.olive,
    paddingHorizontal: sx(14),
    paddingVertical: sy(8),
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  roleBadgeText: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  roleEmail: {
    fontSize: sx(13),
    color: colors.textMuted,
    marginTop: sy(2),
  },
  heroTitle: {
    fontSize: sx(20),
    fontWeight: '700',
    color: colors.textDark,
    marginTop: sy(4),
  },
  heroSubtitle: {
    fontSize: sx(14),
    color: colors.textMuted,
    lineHeight: sy(20),
  },
  progressCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    padding: sx(20),
    gap: sy(14),
    borderWidth: 1,
    borderColor: colors.borderInput,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  progressCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(14),
  },
  progressCardHeaderText: {
    flex: 1,
    gap: sy(4),
  },
  progressCardEyebrow: {
    fontSize: sx(11),
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.olive,
    letterSpacing: 0.8,
  },
  progressCardTitle: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
    lineHeight: sy(22),
  },
  progressCardCta: {
    backgroundColor: colors.olive,
    borderRadius: 14,
    paddingVertical: sy(12),
    paddingHorizontal: sx(18),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sx(6),
  },
  progressCardCtaText: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  missingList: {
    gap: sy(8),
    paddingLeft: sx(4),
  },
  missingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
  },
  missingDot: {
    width: sx(8),
    height: sx(8),
    borderRadius: sx(4),
    borderWidth: 1.5,
    borderColor: colors.borderInput,
  },
  missingText: {
    flex: 1,
    fontSize: sx(13),
    color: colors.textMuted,
  },
  actionsRow: {
    gap: sy(10),
  },
  primaryAction: {
    minHeight: sy(54),
    borderRadius: 20,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(18),
  },
  primaryActionDisabled: {
    opacity: 0.55,
  },
  primaryActionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
  },
  primaryActionText: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
  },
  primaryActionHelper: {
    fontSize: sx(12),
    color: colors.textMuted,
    lineHeight: sy(18),
  },
  helperBanner: {
    backgroundColor: colors.bgInput,
    borderRadius: 14,
    paddingVertical: sy(10),
    paddingHorizontal: sx(16),
  },
  helperBannerText: {
    fontSize: sx(13),
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: sy(18),
  },
  sectionTitle: {
    fontSize: sx(12),
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginTop: sy(4),
  },
  activityItem: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: sx(18),
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(14),
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  activityIconWrap: {
    width: sx(36),
    height: sx(36),
    borderRadius: sx(18),
    backgroundColor: colors.oliveLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityText: {
    flex: 1,
    gap: sy(4),
  },
  activityTitle: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textDark,
  },
  activitySub: {
    fontSize: sx(13),
    lineHeight: sy(19),
    color: colors.textMuted,
  },
  activityChevron: {
    opacity: 0.5,
  },
});
