import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import { isRoleAllowed } from '../../utils/permissions';
import { resolveRole } from '../../utils/roles';
import type { UserRole } from '../../types/auth';

type Props = {
  allowedRoles: UserRole[];
  children: React.ReactNode;
};

export default function RoleGuard({ allowedRoles, children }: Props) {
  const { profile, user, logout } = useAuth();
  const role = resolveRole(profile?.role) ?? resolveRole(user?.user_metadata?.role);

  if (isRoleAllowed(role, allowedRoles)) {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Acceso no autorizado</Text>
      <Text style={styles.message}>
        Tu cuenta no tiene permisos para ingresar a esta sección.
        Cerrá sesión y volvé a entrar con el rol correcto.
      </Text>
      <Pressable style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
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
