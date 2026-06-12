import React, { useEffect, useMemo } from 'react';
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
import { useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducerOrders } from '../../context/ProducerOrdersContext';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { RoleStackParamList } from '../../navigation/roleNavigation';

// Rutas navegables sin parámetros (ProductDetail exige params y queda excluida)
type NoParamRoute = {
  [K in keyof RoleStackParamList]: undefined extends RoleStackParamList[K] ? K : never;
}[keyof RoleStackParamList];

type NavItem = {
  label: string;
  icon: string;
  route?: NoParamRoute;
  note?: string;
  comingSoon?: boolean;
};

function NavIcon({ name, size, color }: { name: string; size: number; color: string }) {
  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M4 12L12 5L20 12" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M6 12V19C6 19.5 6.5 20 7 20H10V15H14V20H17C17.5 20 18 19.5 18 19V12" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'profile':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={8} r={3.5} stroke={color} strokeWidth={1.8} />
          <Path d="M5.5 20C5.5 16.5 8.4 14 12 14C15.6 14 18.5 16.5 18.5 20" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case 'edit':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M15.5 5.5L18.5 8.5M4 20H7L17.5 9.5L14.5 6.5L4 17V20Z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'publish':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x={4} y={4} width={7} height={7} rx={1.5} stroke={color} strokeWidth={1.8} />
          <Rect x={13} y={4} width={7} height={7} rx={1.5} stroke={color} strokeWidth={1.8} />
          <Rect x={4} y={13} width={7} height={7} rx={1.5} stroke={color} strokeWidth={1.8} />
          <Rect x={13} y={13} width={7} height={7} rx={1.5} stroke={color} strokeWidth={1.8} />
        </Svg>
      );
    case 'orders':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={6} width={18} height={14} rx={2} stroke={color} strokeWidth={1.8} />
          <Path d="M3 10H21" stroke={color} strokeWidth={1.8} />
          <Path d="M8 6V4C8 3 9 2 10 2H14C15 2 16 3 16 4V6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case 'market':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={11} cy={11} r={6} stroke={color} strokeWidth={1.8} />
          <Path d="M15.5 15.5L20 20" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M8 11H14M11 8V14" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case 'trips':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={7} width={11} height={8} rx={1.5} stroke={color} strokeWidth={1.8} />
          <Path d="M14 10H18L20.5 12.5V15H14V10Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Circle cx={8} cy={17.5} r={1.7} stroke={color} strokeWidth={1.8} />
          <Circle cx={18} cy={17.5} r={1.7} stroke={color} strokeWidth={1.8} />
        </Svg>
      );
    case 'cart':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M6 2L3 6V20C3 20.5 3.5 21 4 21H20C20.5 21 21 20.5 21 20V6L18 2H6Z"
            stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M3 6H21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M16 10C16 12.2 14.2 14 12 14C9.8 14 8 12.2 8 10"
            stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'pedidos':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x={4} y={3} width={16} height={18} rx={2} stroke={color} strokeWidth={1.8} />
          <Path d="M8 8H16M8 12H16M8 16H12" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    default:
      return null;
  }
}

export default function AppShell({
  navigation,
  title,
  subtitle,
  rightSlot,
  children,
}: {
  navigation: NativeStackNavigationProp<RoleStackParamList, any>;
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  const route = useRoute();
  const { profile } = useAuth();
  const { itemCount } = useCart();
  const { pendingCount, notification, dismissNotification } = useProducerOrders();

  // Show an immediate alert when a new order arrives for the producer
  useEffect(() => {
    if (!notification || profile?.role !== 'producer') return;
    Alert.alert(
      '📦 Nuevo pedido recibido',
      `${notification.buyer_name} solicitó ${notification.quantity} ${notification.unit} de ${notification.product_name}.\n\n¿Querés responder ahora?`,
      [
        {
          text: 'Ver pedido',
          onPress: () => {
            dismissNotification();
            if (route.name !== 'ProducerOrders') {
              navigation.navigate('ProducerOrders');
            }
          },
        },
        {
          text: 'Ahora no',
          style: 'cancel',
          onPress: dismissNotification,
        },
      ],
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notification]);

  const menuItems = useMemo<NavItem[]>(() => {
    const base: NavItem[] = [
      { label: 'Inicio', icon: 'home', route: 'Home' },
    ];

    if (profile?.role === 'producer') {
      return [
        ...base,
        { label: 'Publicar', icon: 'publish', route: 'Publications' },
        { label: 'Pedidos', icon: 'pedidos', route: 'ProducerOrders' as NoParamRoute },
      ];
    }

    if (profile?.role === 'buyer') {
      return [
        ...base,
        { label: 'Marketplace', icon: 'market', route: 'Marketplace' as NoParamRoute },
        { label: 'Carrito', icon: 'cart', route: 'Cart' as NoParamRoute },
        { label: 'Mis reservas', icon: 'orders', route: 'MyReservations' as NoParamRoute },
      ];
    }

    return [...base, { label: 'Viajes', icon: 'trips', note: 'Pronto', comingSoon: true }];
  }, [profile?.role]);

  function handleNavigate(item: NavItem) {
    if (item.comingSoon) {
      Alert.alert('Próximamente', 'Esta sección queda preparada para las próximas pantallas.');
      return;
    }

    if (!item.route || route.name === item.route) return;
    navigation.navigate(item.route);
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.titleWrap}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>

          <View style={styles.headerActions}>{rightSlot}</View>
        </View>

        <View style={styles.body}>{children}</View>
      </SafeAreaView>

      <SafeAreaView style={styles.bottomSafeArea} edges={['bottom']}>
        <View style={styles.bottomBarOuter}>
          <LinearGradient
            colors={['rgba(255,255,255,0.96)', 'rgba(250,248,242,0.92)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bottomBarWrap}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.bottomBarContent}
            >
              {menuItems.map((item) => {
                const active = item.route === route.name;
                const iconColor = active ? colors.olive : colors.textMuted;
                const showBadge =
                  (item.icon === 'cart' && itemCount > 0) ||
                  (item.icon === 'pedidos' && pendingCount > 0);
                const badgeCount = item.icon === 'pedidos' ? pendingCount : itemCount;
                return (
                  <Pressable
                    key={item.label}
                    style={[styles.navItem, active && styles.navItemActive]}
                    onPress={() => handleNavigate(item)}
                  >
                    {active ? (
                      <LinearGradient
                        colors={['#F2F1EE', '#E6E2DA']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.activePill}
                      >
                        <View style={styles.iconWrap}>
                          <NavIcon name={item.icon} size={sx(18)} color={iconColor} />
                          {showBadge ? (
                            <View style={styles.badge}>
                              <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={[styles.navLabel, styles.navLabelActive]}>{item.label}</Text>
                        {item.note ? <Text style={styles.navNote}>{item.note}</Text> : null}
                      </LinearGradient>
                    ) : (
                      <>
                        <View style={styles.iconWrap}>
                          <NavIcon name={item.icon} size={sx(18)} color={iconColor} />
                          {showBadge ? (
                            <View style={styles.badge}>
                              <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.navLabel}>{item.label}</Text>
                        {item.note ? <Text style={styles.navNote}>{item.note}</Text> : null}
                      </>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </LinearGradient>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgMain,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: sx(20),
    paddingTop: sy(8),
    paddingBottom: sy(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(12),
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: colors.textDark,
    fontSize: sx(20),
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: sx(13),
    marginTop: sy(2),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
  },
  body: {
    flex: 1,
    paddingBottom: sy(80),
  },
  bottomSafeArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  bottomBarOuter: {
    marginHorizontal: sx(48),
    marginBottom: sy(8),
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  bottomBarWrap: {
    borderRadius: 999,
    padding: sx(3),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    overflow: 'hidden',
  },
  bottomBarContent: {
    flex: 1,
    justifyContent: 'space-evenly',
  },
  navItem: {
    minWidth: sx(56),
    minHeight: sy(46),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: sy(2),
  },
  navItemActive: {},
  activePill: {
    minWidth: sx(56),
    minHeight: sy(46),
    borderRadius: 999,
    paddingHorizontal: sx(14),
    paddingVertical: sy(4),
    alignItems: 'center',
    justifyContent: 'center',
    gap: sy(2),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  navLabel: {
    color: colors.textMuted,
    fontSize: sx(10),
    fontWeight: '600',
    textAlign: 'center',
  },
  navLabelActive: {
    color: colors.olive,
    fontWeight: '700',
  },
  navNote: {
    color: colors.textMuted,
    fontSize: sx(8),
    fontWeight: '600',
    textAlign: 'center',
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -sy(5),
    right: -sx(6),
    backgroundColor: colors.error,
    borderRadius: 999,
    minWidth: sx(15),
    height: sy(15),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(3),
  },
  badgeText: {
    fontSize: sx(8),
    fontWeight: '700',
    color: '#fff',
  },
});
