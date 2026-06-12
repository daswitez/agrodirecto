import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { sx, sy } from '../utils/scale';
import { resolveRole } from '../utils/roles';
import ProducerNavigator from './ProducerNavigator';
import BuyerNavigator from './BuyerNavigator';
import CarrierNavigator from './CarrierNavigator';

export default function AppNavigator() {
  const { profile, user, logout } = useAuth();
  const resolvedRole = resolveRole(profile?.role) ?? resolveRole(user?.user_metadata?.role);
  const rawProfileRole = profile?.role;
  const rawMetadataRole = user?.user_metadata?.role;

  switch (resolvedRole) {
    case 'producer':
      return <ProducerNavigator />;
    case 'buyer':
      return <BuyerNavigator />;
    case 'carrier':
      return <CarrierNavigator />;
    default:
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Rol no disponible</Text>
          <Text style={styles.message}>
            Esta cuenta quedó inconsistente: no tiene rol guardado. Como el rol se define al registrarte,
            esta cuenta vieja quedó mal creada. Cerrá sesión y registrate de nuevo.
          </Text>

          <View style={styles.debugCard}>
            <Text style={styles.debugTitle}>Diagnóstico</Text>
            <Text style={styles.debugText}>profile.role: {String(rawProfileRole ?? 'null')}</Text>
            <Text style={styles.debugText}>user_metadata.role: {String(rawMetadataRole ?? 'null')}</Text>
          </View>

          <Pressable style={styles.button} onPress={logout}>
            <Text style={styles.buttonText}>Cerrar sesión</Text>
          </Pressable>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgMain,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: sx(28),
    gap: sy(14),
  },
  title: {
    fontSize: sx(24),
    fontWeight: '700',
    color: colors.textDark,
    textAlign: 'center',
  },
  message: {
    fontSize: sx(15),
    lineHeight: sy(22),
    color: colors.textMuted,
    textAlign: 'center',
  },
  debugCard: {
    width: '100%',
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 16,
    paddingHorizontal: sx(18),
    paddingVertical: sy(14),
    gap: sy(6),
  },
  debugTitle: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.textDark,
  },
  debugText: {
    fontSize: sx(13),
    color: colors.textMuted,
  },
  button: {
    marginTop: sy(10),
    minWidth: sx(180),
    height: sy(52),
    borderRadius: 16,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(24),
  },
  buttonText: {
    color: colors.textOnDark,
    fontSize: sx(16),
    fontWeight: '700',
  },
});
