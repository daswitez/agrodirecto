import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CarrierHomeScreen from '../screens/app/CarrierHomeScreen';
import ProfileScreen from '../screens/app/ProfileScreen';
import EditProfileScreen from '../screens/app/EditProfileScreen';
import type { RoleStackParamList } from './roleNavigation';

const Stack = createNativeStackNavigator<RoleStackParamList>();

export default function CarrierNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Home" component={CarrierHomeScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    </Stack.Navigator>
  );
}
