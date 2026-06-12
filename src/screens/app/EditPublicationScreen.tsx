import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Controller, type SubmitErrorHandler, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppShell from '../../components/layout/AppShell';
import RoleGuard from '../../components/auth/RoleGuard';
import SelectField from '../../components/form/SelectField';
import { useAuth } from '../../context/AuthContext';
import { publicationService } from '../../services/publicationService';
import { colors } from '../../theme';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import type { ProductPublication, PublicationForm, PublicationStatus } from '../../types/auth';
import { sx, sy } from '../../utils/scale';
import { PRODUCT_CATEGORY_OPTIONS, UNIT_OF_MEASURE_OPTIONS } from '../../data/profileOptions';
import { publicationSchema } from '../../validation/publication';
import { availabilityDateAfterDays, availabilityStatusLabel, formatAvailability, isPreventa } from '../../utils/geo';

const STATUS_OPTIONS = [
  { label: 'Borrador', value: 'draft' },
  { label: 'Disponible', value: 'published' },
  { label: 'Pausado', value: 'paused' },
  { label: 'Agotado', value: 'sold_out' },
];

type Props = NativeStackScreenProps<RoleStackParamList, 'EditPublication'>;

export default function EditPublicationScreen({ navigation, route }: Props) {
  const { profile } = useAuth();
  const publicationId = route.params?.publicationId;
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(publicationId));
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  const defaultValues = useMemo<PublicationForm>(() => ({
    product_name: '',
    category: null,
    quantity_kg: '',
    unit_price: '',
    currency: 'BOB',
    unit_of_measure: 'kg',
    available_from: '',
    available_until: '',
    description: '',
    status: 'published',
    photo_urls: [],
  }), []);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<PublicationForm>({
    defaultValues,
    resolver: zodResolver(publicationSchema),
    mode: 'onTouched',
  });
  const photoUrls = watch('photo_urls');
  const availableFrom = watch('available_from');
  const preventa = isPreventa(availableFrom);

  useEffect(() => {
    async function loadPublication() {
      if (!publicationId) return;
      try {
        const item = await publicationService.getById(publicationId);
        reset(toForm(item));
      } catch (error: any) {
        Alert.alert('No pudimos cargar la publicación', error?.message ?? 'Intenta de nuevo.');
        navigation.goBack();
      } finally {
        setIsLoading(false);
      }
    }

    loadPublication();
  }, [publicationId, navigation, reset]);

  if (!profile) return null;

  async function handlePickImages() {
    if (!profile) return;
    setLoadingPhotos(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permiso requerido', 'Necesitamos acceso a tus fotos para subir imágenes de la cosecha.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.9,
        base64: true,
        selectionLimit: 4,
      });

      if (result.canceled) return;

      const MAX_SIZE = 52_428_800; // 50 MiB
      const validAssets = result.assets.filter((asset) => {
        const invalidSize = asset.fileSize != null && asset.fileSize > MAX_SIZE;
        const invalidMime = !asset.mimeType?.startsWith('image/');
        if (invalidSize || invalidMime) {
          Alert.alert('Formato o tamaño de imagen no válido', 'Solo se aceptan imágenes (jpg, png, webp) de hasta 50 MB.');
          setError('photo_urls', { message: 'Usá imágenes jpg, png o webp de hasta 50 MB.' });
          return false;
        }
        return true;
      });

      if (validAssets.length === 0) return;

      const uploads = await publicationService.uploadPhotos(
        profile.id,
        validAssets.map((asset) => ({ uri: asset.uri, mimeType: asset.mimeType, base64: asset.base64 }))
      );

      setValue('photo_urls', [...(photoUrls ?? []), ...uploads].slice(0, 4), {
        shouldDirty: true,
        shouldValidate: true,
      });
      clearErrors('photo_urls');
    } catch (error: any) {
      Alert.alert('No pudimos subir las fotos', error?.message ?? 'Intenta de nuevo.');
    } finally {
      setLoadingPhotos(false);
    }
  }

  function removePhoto(url: string) {
    setValue('photo_urls', (photoUrls ?? []).filter((item) => item !== url), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  async function onSubmit(values: PublicationForm) {
    if (!profile) return;
    if (profile.role !== 'producer') {
      Alert.alert('Acceso no autorizado', 'Solo una cuenta de productor puede publicar productos.');
      return;
    }
    setIsSaving(true);
    try {
      if (publicationId) {
        await publicationService.update(publicationId, values);
      } else {
        await publicationService.create({ ...values, status: 'published' }, profile);
      }

      Alert.alert(
        'Publicación guardada',
        publicationId
          ? 'Los cambios se actualizaron correctamente.'
          : preventa
            ? `Tu cosecha quedó publicada en preventa. ${formatAvailability(values.available_from)}.`
            : 'Tu producto ya está disponible en el catálogo.'
      );
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('No pudimos guardar', error?.message ?? 'Intenta de nuevo.');
    } finally {
      setIsSaving(false);
    }
  }

  const onInvalid: SubmitErrorHandler<PublicationForm> = () => {
    Alert.alert('Revisá el formulario', 'Completá los campos marcados antes de publicar el producto.');
  };

  return (
    <RoleGuard allowedRoles={['producer']}>
      <AppShell
        navigation={navigation}
        title={publicationId ? 'Editar cosecha' : 'Nueva cosecha'}
        subtitle="Fotos, precio y fechas de disponibilidad"
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {isLoading ? <Text style={styles.stateText}>Cargando publicación...</Text> : null}

          {!isLoading ? (
            <>
              <SectionTitle title="Producto" />
              <Field
                control={control}
                name="product_name"
                label="Nombre del producto"
                placeholder="Ej. Tomate perita"
                error={errors.product_name?.message}
                required
              />
              <SelectField
                control={control}
                name="category"
                label="Categoría"
                options={PRODUCT_CATEGORY_OPTIONS}
                placeholder="Seleccioná categoría"
                error={errors.category?.message}
                required
              />
              <DescriptionField
                control={control}
                name="description"
                label="Descripción"
                placeholder="Describí la calidad, variedad y estado de tu producto..."
                error={errors.description?.message}
                required
              />
              <View style={styles.fieldRow}>
                <View style={styles.fieldRowItem}>
                  <Field
                    control={control}
                    name="quantity_kg"
                    label="Cantidad disponible"
                    placeholder="Ej. 25"
                    keyboardType="decimal-pad"
                    error={errors.quantity_kg?.message}
                    required
                  />
                </View>
                <View style={styles.fieldRowItem}>
                  <Field
                    control={control}
                    name="unit_price"
                    label="Precio por unidad"
                    placeholder="Ej. 180"
                    keyboardType="decimal-pad"
                    error={errors.unit_price?.message}
                    required
                  />
                </View>
              </View>
              <SelectField
                control={control}
                name="unit_of_measure"
                label="Unidad local"
                options={UNIT_OF_MEASURE_OPTIONS}
                placeholder="Seleccioná kg, arroba, quintal..."
                error={errors.unit_of_measure?.message}
                required
              />
              <Text style={styles.unitHelper}>La cantidad y el precio se interpretan por la unidad seleccionada.</Text>
              <Field control={control} name="currency" label="Moneda" placeholder="BOB" error={errors.currency?.message} required />

              <SectionTitle title="Disponibilidad" />
              <Text style={styles.availabilityIntro}>
                Indicá la fecha estimada en que la cosecha estará lista. Si es futura, se mostrará automáticamente como preventa.
              </Text>
              <View style={styles.dateShortcuts}>
                {[0, 15, 30].map((days) => (
                  <Pressable
                    key={days}
                    style={[
                      styles.dateShortcut,
                      availableFrom === availabilityDateAfterDays(days) && styles.dateShortcutActive,
                    ]}
                    onPress={() => setValue('available_from', availabilityDateAfterDays(days), {
                      shouldDirty: true,
                      shouldValidate: true,
                    })}
                  >
                    <Text style={[
                      styles.dateShortcutText,
                      availableFrom === availabilityDateAfterDays(days) && styles.dateShortcutTextActive,
                    ]}>
                      {days === 0 ? 'Disponible hoy' : `En ${days} días`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.fieldRow}>
                <View style={styles.fieldRowItem}>
                  <Field
                    control={control}
                    name="available_from"
                    label="Fecha estimada"
                    placeholder="YYYY-MM-DD"
                    error={errors.available_from?.message}
                    required
                  />
                </View>
                <View style={styles.fieldRowItem}>
                  <Field
                    control={control}
                    name="available_until"
                    label="Hasta"
                    placeholder="Opcional"
                    error={errors.available_until?.message}
                  />
                </View>
              </View>
              <View style={[styles.publishNotice, preventa && styles.preventaNotice]}>
                <Text style={[styles.publishNoticeTitle, preventa && styles.preventaNoticeTitle]}>
                  Estado visible: {availableFrom ? availabilityStatusLabel(availableFrom) : 'Fecha pendiente'}
                </Text>
                <Text style={styles.publishNoticeBody}>
                  {availableFrom
                    ? preventa
                      ? `${formatAvailability(availableFrom)}. Los compradores podrán reservar antes de la cosecha.`
                      : 'El producto se mostrará como disponible para compra inmediata.'
                    : 'Completá la fecha estimada para definir el estado de la publicación.'}
                </Text>
              </View>
              {publicationId ? (
                <SelectField control={control} name="status" label="Visibilidad" options={STATUS_OPTIONS} placeholder="Seleccioná estado" />
              ) : null}

              <View style={[styles.photosCard, errors.photo_urls && styles.photosCardError]}>
                <Text style={styles.photosTitle}>Fotos del producto *</Text>
                <Text style={styles.photosBody}>Subí entre 1 y 4 fotos para mostrar la variedad, calidad y volumen disponible.</Text>
                <Pressable style={[styles.photoBtn, loadingPhotos && styles.disabled]} onPress={handlePickImages} disabled={loadingPhotos}>
                  <Text style={styles.photoBtnText}>{loadingPhotos ? 'Subiendo fotos...' : 'Agregar fotos'}</Text>
                </Pressable>
                {errors.photo_urls?.message ? <Text style={styles.errorText}>{errors.photo_urls.message}</Text> : null}

                <View style={styles.photoGrid}>
                  {(photoUrls ?? []).map((url) => (
                    <View key={url} style={styles.photoItem}>
                      <Image source={{ uri: url }} style={styles.photoPreview} />
                      <Pressable style={styles.removePhotoBtn} onPress={() => removePhoto(url)}>
                        <Text style={styles.removePhotoText}>Quitar</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>

              <Pressable
                style={[styles.saveBtn, (isSaving || loadingPhotos) && styles.disabled]}
                onPress={handleSubmit(onSubmit, onInvalid)}
                disabled={isSaving || loadingPhotos}
              >
                <Text style={styles.saveBtnText}>{isSaving ? 'Publicando...' : publicationId ? 'Guardar cambios' : 'Publicar producto'}</Text>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
      </AppShell>
    </RoleGuard>
  );
}

function toForm(item: ProductPublication): PublicationForm {
  return {
    id: item.id,
    product_name: item.product_name,
    category: item.category ?? null,
    quantity_kg: String(item.quantity_kg ?? ''),
    unit_price: item.unit_price != null ? String(item.unit_price) : '',
    currency: item.currency ?? 'BOB',
    unit_of_measure: item.unit_of_measure ?? 'kg',
    available_from: item.available_from ?? '',
    available_until: item.available_until ?? '',
    description: item.description ?? '',
    status: item.status as PublicationStatus,
    photo_urls: item.photo_urls ?? [],
  };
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
  error,
  required = false,
}: {
  control: any;
  name: keyof PublicationForm;
  label: string;
  placeholder?: string;
  keyboardType?: 'default' | 'decimal-pad';
  error?: string;
  required?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => (
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>{label}{required ? ' *' : ''}</Text>
          <TextInput
            style={[styles.input, error && styles.inputError]}
            value={value?.toString() ?? ''}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.textPlaceholder}
            keyboardType={keyboardType}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      )}
    />
  );
}

function DescriptionField({
  control,
  name,
  label,
  placeholder,
  error,
  required = false,
}: {
  control: any;
  name: keyof PublicationForm;
  label: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => (
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>{label}{required ? ' *' : ''}</Text>
          <TextInput
            style={[styles.input, styles.multilineInput, error && styles.inputError]}
            value={value?.toString() ?? ''}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.textPlaceholder}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: sx(20),
    paddingBottom: sy(40),
  },
  stateText: {
    fontSize: sx(14),
    color: colors.textMuted,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sx(10),
    marginTop: sy(8),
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
  fieldRow: {
    flexDirection: 'row',
    gap: sx(12),
  },
  fieldRowItem: {
    flex: 1,
  },
  fieldWrap: {
    marginBottom: sy(14),
  },
  label: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: sy(8),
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
  inputError: {
    borderColor: colors.error,
  },
  errorText: {
    marginTop: sy(6),
    fontSize: sx(12),
    color: colors.error,
  },
  unitHelper: {
    marginTop: sy(-8),
    marginBottom: sy(14),
    fontSize: sx(12),
    lineHeight: sy(17),
    color: colors.textMuted,
  },
  availabilityIntro: {
    marginTop: sy(-4),
    marginBottom: sy(12),
    fontSize: sx(13),
    lineHeight: sy(18),
    color: colors.textMuted,
  },
  dateShortcuts: {
    flexDirection: 'row',
    gap: sx(8),
    marginBottom: sy(14),
  },
  dateShortcut: {
    flex: 1,
    minHeight: sy(40),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderInput,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sx(6),
  },
  dateShortcutActive: {
    borderColor: colors.olive,
    backgroundColor: colors.olive,
  },
  dateShortcutText: {
    fontSize: sx(11),
    fontWeight: '700',
    color: colors.textMuted,
    textAlign: 'center',
  },
  dateShortcutTextActive: {
    color: colors.textOnDark,
  },
  multilineInput: {
    minHeight: sy(100),
    paddingTop: sy(12),
    paddingBottom: sy(12),
  },
  photosCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: sx(18),
    gap: sy(12),
    marginBottom: sy(14),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  photosCardError: {
    borderWidth: 1,
    borderColor: colors.error,
  },
  publishNotice: {
    marginBottom: sy(16),
    padding: sx(14),
    borderRadius: 14,
    backgroundColor: colors.oliveLight,
    gap: sy(4),
  },
  preventaNotice: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  publishNoticeTitle: {
    fontSize: sx(14),
    fontWeight: '700',
    color: colors.olive,
  },
  preventaNoticeTitle: {
    color: '#92400E',
  },
  publishNoticeBody: {
    fontSize: sx(12),
    lineHeight: sy(17),
    color: colors.textDark,
  },
  photosTitle: {
    fontSize: sx(16),
    fontWeight: '700',
    color: colors.textDark,
  },
  photosBody: {
    fontSize: sx(13),
    lineHeight: sy(18),
    color: colors.textMuted,
  },
  photoBtn: {
    height: sy(44),
    borderRadius: 14,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBtnText: {
    color: colors.textOnDark,
    fontSize: sx(14),
    fontWeight: '700',
  },
  photoGrid: {
    gap: sy(12),
  },
  photoItem: {
    gap: sy(8),
  },
  photoPreview: {
    width: '100%',
    height: sy(180),
    borderRadius: 14,
    backgroundColor: '#ddd',
  },
  removePhotoBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: sx(10),
    paddingVertical: sy(6),
    borderRadius: 999,
    backgroundColor: '#FEE2E2',
  },
  removePhotoText: {
    color: colors.error,
    fontSize: sx(12),
    fontWeight: '700',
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
  saveBtnText: {
    color: colors.textOnDark,
    fontSize: sx(16),
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.65,
  },
});
