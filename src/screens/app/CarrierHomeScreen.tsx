import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import RoleGuard from '../../components/auth/RoleGuard';
import RoleHomeLayout from '../../components/home/RoleHomeLayout';
import { ROLE_HOME_COPY } from '../../navigation/roleNavigation';
import type { RoleStackParamList } from '../../navigation/roleNavigation';

type Props = NativeStackScreenProps<RoleStackParamList, 'Home'>;

export default function CarrierHomeScreen({ navigation }: Props) {
  return (
    <RoleGuard allowedRoles={['carrier']}>
      <RoleHomeLayout
        role="carrier"
        navigation={navigation}
        showPrimaryAction={false}
        {...ROLE_HOME_COPY.carrier}
      />
    </RoleGuard>
  );
}
