import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { authService } from '../../services/authService';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

const schema = z.object({
  email:    z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});
type FormData = z.infer<typeof schema>;

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setIsLoading(true);
    try {
      await authService.login(data);
    } catch (err: any) {
      Alert.alert('Error al iniciar sesión', err.message ?? 'Intenta de nuevo');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* ── Header oliva ─────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.title}>Bienvenido</Text>
          <Text style={styles.subtitle}>Inicia sesión para continuar</Text>
        </View>

        {/* ── Tarjeta crema ────────────────────────────────────────────────── */}
        <ScrollView
          style={styles.card}
          contentContainerStyle={styles.cardContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >

          {/* Correo electrónico */}
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View>
                <Text style={styles.label}>Correo electrónico</Text>
                <TextInput
                  style={[styles.input, errors.email && styles.inputError]}
                  placeholder="nombre@correo.com"
                  placeholderTextColor={colors.textPlaceholder}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={value}
                  onChangeText={onChange}
                />
                {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}
              </View>
            )}
          />

          {/* Contraseña */}
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View style={{ marginTop: sy(52) }}>
                <Text style={styles.label}>Contraseña</Text>
                <TextInput
                  style={[styles.input, errors.password && styles.inputError]}
                  placeholder="••••••••••"
                  placeholderTextColor={colors.textPlaceholder}
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                />
                {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
              </View>
            )}
          />

          {/* ¿Olvidaste? */}
          <Pressable
            style={{ marginTop: sy(42) }}
            onPress={() => Alert.alert('Recuperar contraseña', 'Esta función estará disponible próximamente.')}
          >
            <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
          </Pressable>

          {/* Botón Ingresar */}
          <Pressable
            style={[styles.btnPrimary, isLoading && styles.btnDisabled, { marginTop: sy(38) }]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
                      >
            <Text style={styles.btnPrimaryText}>
              {isLoading ? 'Ingresando...' : 'Ingresar'}
            </Text>
          </Pressable>

          {/* Botón Crear cuenta */}
          <Pressable
            style={[styles.btnSecondary, { marginTop: sy(14) }]}
            onPress={() => navigation.navigate('Register')}
                      >
            <Text style={styles.btnSecondaryText}>Crear cuenta</Text>
          </Pressable>

          {/* Footer */}
          <Text style={[styles.footer, { marginTop: sy(48) }]}>
            Acceso seguro y rápido
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.olive,
  },
  flex: { flex: 1 },

  header: {
    height: sy(260),
    justifyContent: 'flex-end',
    paddingLeft: sx(28),
    paddingBottom: sy(58),
  },
  title: {
    fontSize: sx(32),
    fontWeight: '700',
    color: colors.textOnDark,
    lineHeight: sx(50),
  },
  subtitle: {
    fontSize: sx(18),
    color: colors.textSubtleOnDark,
    marginTop: sy(8),
  },

  card: {
    flex: 1,
    backgroundColor: colors.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  cardContent: {
    paddingTop: sy(70),
    paddingHorizontal: sx(36),
    paddingBottom: sy(40),
  },

  label: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: sy(10),
  },
  input: {
    height: sy(46),
    backgroundColor: colors.bgInput,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 13,
    paddingHorizontal: sx(16),
    fontSize: sx(14),
    color: colors.textDark,
  },
  inputError: {
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: 4,
  },

  forgotText: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.olive,
    textAlign: 'center',
  },

  btnPrimary: {
    height: sy(52),
    backgroundColor: colors.gold,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnPrimaryText: {
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.textDark,
  },
  btnSecondary: {
    height: sy(52),
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  btnSecondaryText: {
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.olive,
  },

  footer: {
    fontSize: sx(14),
    color: colors.textMuted,
    textAlign: 'center',
  },
});
