import React from 'react';
import { Alert } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import RoleGuard from '../../components/auth/RoleGuard';
import RoleHomeLayout from '../../components/home/RoleHomeLayout';
import { ROLE_HOME_COPY } from '../../navigation/roleNavigation';
import type { RoleStackParamList } from '../../navigation/roleNavigation';
import { useAuth } from '../../context/AuthContext';
import { getProducerPublishReadiness, getProfileCompletion } from '../../utils/profileCompletion';

type Props = NativeStackScreenProps<RoleStackParamList, 'Home'>;

export default function ProducerHomeScreen({ navigation }: Props) {
  const { profile } = useAuth();
  const publishReadiness = getProducerPublishReadiness(profile);
  const completion = getProfileCompletion(profile);

  function goToEditProfile() {
    navigation.navigate('EditProfile');
  }

  function handlePrimaryAction() {
    if (!publishReadiness.canPublish) {
      Alert.alert(
        'Perfil incompleto para publicar',
        'Antes de publicar una cosecha necesitás completar: ' + publishReadiness.missing.join(', '),
        [
          { text: 'Ahora no', style: 'cancel' },
          { text: 'Completar perfil', onPress: goToEditProfile },
        ]
      );
      return;
    }

    navigation.navigate('EditPublication');
  }

  return (
    <RoleGuard allowedRoles={['producer']}>
      <RoleHomeLayout
        role="producer"
        navigation={navigation}
        showHeroCard={false}
        primaryActionEnabled={publishReadiness.canPublish}
        primaryActionHelper={
          publishReadiness.canPublish
            ? 'Tu perfil ya cumple el mínimo para publicar.'
            : `Te faltan ${publishReadiness.missing.length} datos clave para publicar.`
        }
        progressCard={
          !publishReadiness.canPublish
            ? {
                title: 'Completá tu perfil para poder publicar',
                body: 'Todavía te faltan algunos datos clave del productor. Tocá este card y te llevo directo al formulario para terminarlo.',
                progressLabel: `${completion.percentage}% completado`,
                progressPercentage: completion.percentage,
                missingItems: publishReadiness.missing.slice(0, 4),
                actionLabel: 'Ir al formulario',
                onPress: goToEditProfile,
              }
            : undefined
        }
        onPrimaryAction={handlePrimaryAction}
        {...ROLE_HOME_COPY.producer}
      />
    </RoleGuard>
  );
}
