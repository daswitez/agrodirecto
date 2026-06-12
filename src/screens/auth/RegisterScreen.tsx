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
import { ROLE_LABEL } from '../../utils/roles';
import RoleIcon from '../../components/common/RoleIcon';
import type { UserRole } from '../../types/auth';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

const schema = z.object({
  full_name: z.string().min(3, 'Nombre muy corto'),
  email: z.string().email('Email inválido'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
  role: z.enum(['producer', 'buyer', 'carrier'], {
    message: 'Selecciona un rol',
  }),
});

type FormData = z.infer<typeof schema>;

const ROLES: { value: UserRole }[] = [
  { value: 'producer' },
  { value: 'buyer' },
  { value: 'carrier' },
];

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setIsLoading(true);
    try {
      const result = await authService.register(data);
      if (!result.session) {
        Alert.alert(
          'Revisá tu correo',
          'Te enviamos un enlace de confirmación. Abrilo desde el teléfono para volver a AgroDirecto y activar tu cuenta.'
        );
        navigation.goBack();
      }
    } catch (err: any) {
      Alert.alert('Error al registrarse', err.message ?? 'Intenta de nuevo');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <Text style={styles.title}>Crear cuenta</Text>
          <Text style={styles.subtitle}>Completa tu información para comenzar</Text>
        </View>

        <ScrollView
          style={styles.card}
          contentContainerStyle={styles.cardContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Controller
            control={control}
            name="full_name"
            render={({ field: { onChange, value } }) => (
              <View>
                <Text style={styles.label}>Nombre completo</Text>
                <TextInput
                  style={[styles.input, errors.full_name && styles.inputError]}
                  placeholder="Juan Pérez"
                  placeholderTextColor={colors.textPlaceholder}
                  value={value}
                  onChangeText={onChange}
                />
                {errors.full_name && <Text style={styles.errorText}>{errors.full_name.message}</Text>}
              </View>
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGap}>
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

          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGap}>
                <Text style={styles.label}>
                  Teléfono <Text style={styles.optional}>(opcional)</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="+591 70000000"
                  placeholderTextColor={colors.textPlaceholder}
                  keyboardType="phone-pad"
                  value={value}
                  onChangeText={onChange}
                />
              </View>
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGap}>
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

          <Controller
            control={control}
            name="role"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGap}>
                <Text style={styles.label}>¿Cuál es tu rol?</Text>
                <View style={styles.rolesRow}>
                  {ROLES.map((r) => {
                    const selected = value === r.value;
                    return (
                      <Pressable
                        key={r.value}
                        style={[styles.roleCard, selected && styles.roleCardSelected]}
                        onPress={() => onChange(r.value)}
                      >
                        <View style={[styles.roleIconWrap, selected && styles.roleIconWrapSelected]}>
                          <RoleIcon role={r.value} size={28} color={selected ? '#FAF8F2' : '#647B2A'} />
                        </View>
                        <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>
                          {ROLE_LABEL[r.value]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {errors.role && <Text style={styles.errorText}>{errors.role.message}</Text>}
              </View>
            )}
          />

          <Pressable
            style={[styles.btnPrimary, isLoading && styles.btnDisabled, styles.btnTopGap]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
          >
            <Text style={styles.btnPrimaryText}>
              {isLoading ? 'Creando cuenta...' : 'Crear cuenta'}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.btnSecondary, { marginTop: sy(14) }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.btnSecondaryText}>Ya tengo cuenta</Text>
          </Pressable>

          <Text style={[styles.footer, { marginTop: sy(32) }]}>Registro seguro y gratuito</Text>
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
    height: sy(220),
    justifyContent: 'flex-end',
    paddingLeft: sx(28),
    paddingBottom: sy(48),
  },
  title: {
    fontSize: sx(32),
    fontWeight: '700',
    color: colors.textOnDark,
    lineHeight: sx(40),
  },
  subtitle: {
    fontSize: sx(16),
    color: colors.textSubtleOnDark,
    marginTop: sy(10),
  },
  card: {
    flex: 1,
    backgroundColor: colors.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  cardContent: {
    paddingTop: sy(40),
    paddingHorizontal: sx(36),
    paddingBottom: sy(40),
  },
  fieldGap: {
    marginTop: sy(28),
  },
  label: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: sy(10),
  },
  optional: {
    fontWeight: '400',
    color: colors.textMuted,
    fontSize: sx(14),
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
  rolesRow: {
    flexDirection: 'row',
    gap: sx(10),
  },
  roleCard: {
    flex: 1,
    backgroundColor: colors.bgInput,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 13,
    paddingVertical: sy(14),
    alignItems: 'center',
    gap: 6,
  },
  roleCardSelected: {
    backgroundColor: '#EAF0D6',
    borderColor: colors.olive,
    borderWidth: 2,
  },
  roleIconWrap: {
    width: sx(44),
    height: sx(44),
    borderRadius: sx(22),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(100,123,42,0.10)',
    marginBottom: sy(8),
  },
  roleIconWrapSelected: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  roleLabel: {
    fontSize: sx(12),
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
  roleLabelSelected: {
    color: colors.olive,
  },
  btnTopGap: {
    marginTop: sy(28),
  },
  btnPrimary: {
    height: sy(52),
    backgroundColor: colors.gold,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: {
    fontSize: sx(18),
    fontWeight: '700',
    color: colors.textDark,
  },
  btnDisabled: { opacity: 0.6 },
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
