import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import SplashScreen from '../screens/splash/SplashScreen';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import { colors } from '../theme';
import { sx, sy } from '../utils/scale';

export default function RootNavigator() {
  const { session, isLoading, profileMissing, logout } = useAuth();
  const [splashDismissed, setSplashDismissed] = useState(false);

  // Cargando sesión persistida
  if (isLoading) {
    return <SplashScreen isReady={false} onStart={() => {}} />;
  }

  // Onboarding splash — solo si no hay sesión activa
  if (!session && !splashDismissed) {
    return (
      <SplashScreen
        isReady={true}
        onStart={() => setSplashDismissed(true)}
      />
    );
  }

  // Sesión activa pero sin perfil (usuario huérfano)
  if (session && profileMissing) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Perfil incompleto</Text>
        <Text style={styles.errorMessage}>
          Tu cuenta fue creada pero tu perfil no se guardó correctamente.
          Por favor, cerrá sesión y registrate de nuevo.
        </Text>
        <Pressable style={styles.errorButton} onPress={logout}>
          <Text style={styles.errorButtonText}>Cerrar sesión</Text>
        </Pressable>
      </View>
    );
  }

  return session ? <AppNavigator /> : <AuthNavigator />;
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: colors.bgMain,
    justifyContent: 'center',
    alignItems: 'center',
    padding: sx(32),
    gap: 16,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textDark,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  errorButton: {
    marginTop: 8,
    backgroundColor: colors.olive,
    borderRadius: 16,
    paddingVertical: sy(14),
    paddingHorizontal: sx(32),
  },
  errorButtonText: {
    color: colors.textOnDark,
    fontWeight: '700',
    fontSize: 16,
  },
});
