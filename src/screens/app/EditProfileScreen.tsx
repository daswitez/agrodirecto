import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import MapView, { Marker, type MapPressEvent, type Region } from 'react-native-maps';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { colors } from '../../theme';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { UpdateProfileForm } from '../../types/auth';
import { sx, sy } from '../../utils/scale';
import AppShell from '../../components/layout/AppShell';
import SelectField from '../../components/form/SelectField';
import {
  BUYER_TYPE_OPTIONS,
  COVERAGE_AREA_OPTIONS,
  DEPARTMENT_OPTIONS,
  MUNICIPALITIES_BY_PROVINCE,
  PRODUCTION_TYPE_OPTIONS,
  SANTA_CRUZ_PROVINCES,
} from '../../data/profileOptions';
import {
  formatCoordinates,
  isWithinSantaCruz,
  SANTA_CRUZ_REGION,
  type Coordinates,
} from '../../utils/geo';

const FIELD_LABELS = {
  producer: 'Información productiva',
  buyer: 'Información comercial',
  carrier: 'Información logística',
} as const;

type Props = NativeStackScreenProps<RoleStackParamList, 'EditProfile'>;

export default function EditProfileScreen({ navigation }: Props) {
  const { profile, refreshProfile, user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [mapFeedback, setMapFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const mapRef = useRef<MapView | null>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showMapFeedback(feedback: { type: 'success' | 'error'; message: string }) {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setMapFeedback(feedback);
    feedbackTimer.current = setTimeout(() => setMapFeedback(null), 4000);
  }

  useEffect(() => {
    return () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    };
  }, []);

  const defaultValues = useMemo<UpdateProfileForm>(() => ({
    full_name: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    department: profile?.department ?? 'Santa Cruz',
    province: profile?.province ?? '',
    municipality: profile?.municipality ?? '',
    community: profile?.community ?? '',
    farm_name: profile?.farm_name ?? '',
    latitude: profile?.latitude != null ? String(profile.latitude) : '',
    longitude: profile?.longitude != null ? String(profile.longitude) : '',
    location_notes: profile?.location_notes ?? '',
    location_source: profile?.location_source ?? undefined,
    location_precision_meters: profile?.location_precision_meters != null ? String(profile.location_precision_meters) : '',
    production_type: profile?.production_type ?? '',
    cultivated_area_ha: profile?.cultivated_area_ha != null ? String(profile.cultivated_area_ha) : '',
    estimated_capacity_kg: profile?.estimated_capacity_kg != null ? String(profile.estimated_capacity_kg) : '',
    harvest_window_start: profile?.harvest_window_start ?? '',
    harvest_window_end: profile?.harvest_window_end ?? '',
    company_name: profile?.company_name ?? '',
    buyer_type: profile?.buyer_type ?? '',
    monthly_demand_kg: profile?.monthly_demand_kg != null ? String(profile.monthly_demand_kg) : '',
    coverage_area: profile?.coverage_area ?? '',
    fleet_size: profile?.fleet_size != null ? String(profile.fleet_size) : '',
    capacity_kg: profile?.capacity_kg != null ? String(profile.capacity_kg) : '',
    cold_chain: Boolean(profile?.cold_chain),
  }), [profile]);

  const { control, handleSubmit, watch, setValue } = useForm<UpdateProfileForm>({ defaultValues });

  const latitudeValue = watch('latitude');
  const longitudeValue = watch('longitude');
  const provinceValue = watch('province');
  const municipalityValue = watch('municipality');
  const locationSource = watch('location_source');
  const locationPrecision = watch('location_precision_meters');
  const municipalityOptions = useMemo(
    () => MUNICIPALITIES_BY_PROVINCE[provinceValue ?? ''] ?? [],
    [provinceValue]
  );

  useEffect(() => {
    const validValues = municipalityOptions.map((option) => option.value);
    if (municipalityValue && !validValues.includes(municipalityValue)) {
      setValue('municipality', '', { shouldDirty: true });
    }
  }, [municipalityOptions, municipalityValue, setValue]);

  if (!profile || !user) return null;

  const selectedCoords = parseCoordinates(latitudeValue, longitudeValue);
  const initialMapRegion: Region = selectedCoords
    ? {
        latitude: selectedCoords.latitude,
        longitude: selectedCoords.longitude,
        latitudeDelta: 0.18,
        longitudeDelta: 0.18,
      }
    : SANTA_CRUZ_REGION;

  async function onSubmit(values: UpdateProfileForm) {
    if (!user || !profile) return;
    setIsSaving(true);
    try {
      await authService.updateProfile(user.id, values, profile.role);
      await refreshProfile();
      Alert.alert('Perfil actualizado', 'Tu información fue guardada correctamente.');
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('No pudimos guardar', error?.message ?? 'Intenta de nuevo.');
    } finally {
      setIsSaving(false);
    }
  }

  function applyCoordinates(coords: Coordinates, source: 'gps' | 'map_pin', precisionMeters?: number | null) {
    if (!isWithinSantaCruz(coords)) {
      showMapFeedback({
        type: 'error',
        message: 'Ese punto cayó fuera del departamento de Santa Cruz. Se mantiene tu última ubicación válida.',
      });
      return;
    }

    setValue('latitude', coords.latitude.toFixed(6), { shouldDirty: true });
    setValue('longitude', coords.longitude.toFixed(6), { shouldDirty: true });
    setValue('location_source', source, { shouldDirty: true });
    setValue('location_precision_meters', precisionMeters != null ? String(Math.round(precisionMeters)) : '', { shouldDirty: true });
    setValue('department', 'Santa Cruz', { shouldDirty: true });
    showMapFeedback({
      type: 'success',
      message: source === 'gps'
        ? 'Ubicación capturada correctamente dentro de Santa Cruz.'
        : 'Pin guardado correctamente dentro de Santa Cruz.',
    });
    mapRef.current?.animateToRegion({
      latitude: coords.latitude,
      longitude: coords.longitude,
      latitudeDelta: 0.18,
      longitudeDelta: 0.18,
    }, 350);
  }

  function handleMapPress(event: MapPressEvent) {
    const coords = event.nativeEvent.coordinate;
    applyCoordinates(coords, 'map_pin');
  }

  async function handleUseCurrentLocation() {
    setIsLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permiso denegado', 'Necesitamos permiso de ubicación para marcar tu predio exacto.');
        return;
      }

      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      applyCoordinates(
        {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        },
        'gps',
        current.coords.accuracy ?? null,
      );
    } catch {
      Alert.alert('No pudimos obtener tu ubicación', 'Verificá que el GPS esté activo e intentá de nuevo.');
    } finally {
      setIsLocating(false);
    }
  }

  return (
    <AppShell navigation={navigation} title="Editar perfil" subtitle="Ubicación y datos operativos">
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <SectionTitle title="Datos base" />
          <Field control={control} name="full_name" label="Nombre completo" placeholder="Ej: Juan Pérez" />
          <Field control={control} name="phone" label="Teléfono" keyboardType="phone-pad" placeholder="+591 71234567" />

          <SectionTitle title="Identidad geográfica" />
          <SelectField control={control} name="department" label="Departamento" options={DEPARTMENT_OPTIONS} disabled />
          <SelectField control={control} name="province" label="Provincia" options={SANTA_CRUZ_PROVINCES} />
          <SelectField
            control={control}
            name="municipality"
            label="Municipio"
            options={municipalityOptions}
            placeholder={provinceValue ? 'Seleccioná un municipio' : 'Primero elegí una provincia'}
            disabled={!provinceValue}
          />
          {profile.role === 'producer' && (
            <>
              <Field control={control} name="community" label="Comunidad / zona" placeholder="Ej: Valle Grande" />
              <Field control={control} name="farm_name" label="Predio" placeholder="Ej: Finca Los Andes" />

              <View style={styles.mapCard}>
                <Text style={styles.mapTitle}>Marcá tu ubicación exacta en Santa Cruz</Text>
                <Text style={styles.mapBody}>
                  El mapa arranca mostrando el departamento de Santa Cruz. Tocá el punto exacto de tu predio o usá tu ubicación actual si estás en campo.
                </Text>

                <MapView
                  ref={mapRef}
                  style={styles.map}
                  initialRegion={initialMapRegion}
                  onPress={handleMapPress}
                >
                  {selectedCoords ? <Marker coordinate={selectedCoords} /> : null}
                </MapView>

                <View style={styles.mapActions}>
                  <Pressable style={styles.mapPrimaryBtn} onPress={handleUseCurrentLocation}>
                    <Text style={styles.mapPrimaryBtnText}>
                      {isLocating ? 'Buscando ubicación...' : 'Usar mi ubicación'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.coordsBox}>
                  <Text style={styles.coordsLabel}>Coordenadas seleccionadas</Text>
                  <Text style={styles.coordsValue}>{formatCoordinates(selectedCoords)}</Text>
                  <Text style={styles.coordsMeta}>
                    Fuente: {formatLocationSource(locationSource)}
                    {locationPrecision ? ` · Precisión aprox. ${locationPrecision} m` : ''}
                  </Text>
                </View>

                {mapFeedback ? (
                  <View style={[styles.feedbackBox, mapFeedback.type === 'error' ? styles.feedbackError : styles.feedbackSuccess]}>
                    <Text style={[styles.feedbackText, mapFeedback.type === 'error' ? styles.feedbackTextError : styles.feedbackTextSuccess]}>
                      {mapFeedback.message}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Field control={control} name="location_notes" label="Notas de ubicación" multiline placeholder="Ej: A 2 km del camino principal..." />
            </>
          )}

          <SectionTitle title={FIELD_LABELS[profile.role]} />

          {profile.role === 'producer' && (
            <>
              <SelectField control={control} name="production_type" label="Rubro productivo" options={PRODUCTION_TYPE_OPTIONS} />
              <Field control={control} name="cultivated_area_ha" label="Superficie cultivada (ha)" keyboardType="decimal-pad" placeholder="Ej: 50" />
              <Field control={control} name="estimated_capacity_kg" label="Capacidad estimada (kg)" keyboardType="decimal-pad" placeholder="Ej: 12000" />
              <View style={styles.dateRow}>
                <View style={styles.dateField}>
                  <Field control={control} name="harvest_window_start" label="Inicio cosecha" placeholder="YYYY-MM-DD" />
                </View>
                <View style={styles.dateField}>
                  <Field control={control} name="harvest_window_end" label="Fin cosecha" placeholder="YYYY-MM-DD" />
                </View>
              </View>
            </>
          )}

          {profile.role === 'buyer' && (
            <>
              <Field control={control} name="company_name" label="Empresa" placeholder="Ej: Distribuidora ABC" />
              <SelectField control={control} name="buyer_type" label="Tipo de comprador" options={BUYER_TYPE_OPTIONS} />
              <Field control={control} name="monthly_demand_kg" label="Demanda mensual (kg)" keyboardType="decimal-pad" placeholder="Ej: 5000" />
              <SelectField control={control} name="coverage_area" label="Cobertura" options={COVERAGE_AREA_OPTIONS} />
            </>
          )}

          {profile.role === 'carrier' && (
            <>
              <Field control={control} name="company_name" label="Empresa" placeholder="Ej: Transportes XYZ" />
              <Field control={control} name="fleet_size" label="Tamaño de flota" keyboardType="number-pad" placeholder="Ej: 5" />
              <Field control={control} name="capacity_kg" label="Capacidad de carga (kg)" keyboardType="decimal-pad" placeholder="Ej: 15000" />
              <SelectField control={control} name="coverage_area" label="Cobertura" options={COVERAGE_AREA_OPTIONS} />
              <Controller
                control={control}
                name="cold_chain"
                render={({ field: { value, onChange } }) => (
                  <View style={styles.switchRow}>
                    <View style={styles.switchTextWrap}>
                      <Text style={styles.label}>Cadena de frío</Text>
                      <Text style={styles.helper}>Activá esto si tu operación soporta transporte refrigerado.</Text>
                    </View>
                    <Switch value={Boolean(value)} onValueChange={onChange} trackColor={{ true: colors.olive }} />
                  </View>
                )}
              />
            </>
          )}

          <Pressable
            style={[styles.saveBtn, isSaving && styles.disabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSaving}
          >
            <Text style={styles.saveText}>{isSaving ? 'Guardando...' : 'Guardar cambios'}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppShell>
  );
}

function parseCoordinates(latitude?: string, longitude?: string): Coordinates | null {
  const lat = latitude ? Number(latitude) : NaN;
  const lng = longitude ? Number(longitude) : NaN;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { latitude: lat, longitude: lng };
}

function formatLocationSource(source?: string) {
  switch (source) {
    case 'gps': return 'GPS';
    case 'map_pin': return 'Pin en mapa';
    case 'manual': return 'Manual';
    case 'admin': return 'Administrador';
    default: return 'Pendiente';
  }
}

function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.sectionTitleWrap}>
      <View style={styles.sectionBar} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function Field({
  control,
  name,
  label,
  placeholder,
  keyboardType,
  multiline = false,
}: {
  control: any;
  name: keyof UpdateProfileForm;
  label: string;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'decimal-pad' | 'number-pad';
  multiline?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => (
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            style={[styles.input, multiline && styles.inputMultiline]}
            value={typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value?.toString() ?? ''}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.textPlaceholder}
            keyboardType={keyboardType}
            multiline={multiline}
            textAlignVertical={multiline ? 'top' : 'center'}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: sx(20),
    paddingBottom: sy(36),
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
    marginTop: sy(20),
    marginBottom: sy(12),
  },
  sectionBar: {
    width: sx(3),
    height: sy(18),
    borderRadius: 2,
    backgroundColor: colors.olive,
  },
  sectionTitle: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.olive,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  fieldWrap: {
    marginBottom: sy(14),
  },
  dateRow: {
    flexDirection: 'row',
    gap: sx(12),
  },
  dateField: {
    flex: 1,
  },
  label: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: sy(8),
  },
  helper: {
    fontSize: sx(12),
    color: colors.textMuted,
    lineHeight: sy(17),
  },
  input: {
    minHeight: sy(48),
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 14,
    paddingHorizontal: sx(14),
    fontSize: sx(14),
    color: colors.textDark,
  },
  inputMultiline: {
    minHeight: sy(96),
    paddingTop: sy(12),
  },
  mapCard: {
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 18,
    padding: sx(14),
    gap: sy(12),
    marginBottom: sy(14),
  },
  mapTitle: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
  },
  mapBody: {
    fontSize: sx(13),
    lineHeight: sy(18),
    color: colors.textMuted,
  },
  map: {
    width: '100%',
    height: sy(240),
    borderRadius: 16,
  },
  mapActions: {
    flexDirection: 'row',
    gap: sx(10),
  },
  mapPrimaryBtn: {
    flex: 1,
    height: sy(46),
    backgroundColor: colors.olive,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(12),
  },
  mapPrimaryBtnText: {
    color: colors.textOnDark,
    fontSize: sx(14),
    fontWeight: '700',
  },
  coordsBox: {
    backgroundColor: '#F3F1EC',
    borderRadius: 14,
    padding: sx(12),
    gap: sy(4),
  },
  coordsLabel: {
    fontSize: sx(12),
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  coordsValue: {
    fontSize: sx(15),
    color: colors.textDark,
    fontWeight: '700',
  },
  coordsMeta: {
    fontSize: sx(12),
    lineHeight: sy(17),
    color: colors.textMuted,
  },
  feedbackBox: {
    borderRadius: 14,
    paddingHorizontal: sx(12),
    paddingVertical: sy(10),
  },
  feedbackError: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  feedbackSuccess: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  feedbackText: {
    fontSize: sx(12),
    lineHeight: sy(17),
    fontWeight: '600',
  },
  feedbackTextError: {
    color: '#991B1B',
  },
  feedbackTextSuccess: {
    color: '#166534',
  },
  switchRow: {
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderInput,
    padding: sx(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: sx(12),
    marginBottom: sy(14),
  },
  switchTextWrap: {
    flex: 1,
    gap: sy(4),
  },
  saveBtn: {
    marginTop: sy(20),
    height: sy(52),
    borderRadius: 16,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  saveText: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textOnDark,
  },
  disabled: {
    opacity: 0.65,
  },
});
