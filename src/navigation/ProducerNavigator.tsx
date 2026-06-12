import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProducerHomeScreen from '../screens/app/ProducerHomeScreen';
import ProfileScreen from '../screens/app/ProfileScreen';
import EditProfileScreen from '../screens/app/EditProfileScreen';
import ProducerPublicationsScreen from '../screens/app/ProducerPublicationsScreen';
import EditPublicationScreen from '../screens/app/EditPublicationScreen';
import ProducerOrdersScreen from '../screens/app/ProducerOrdersScreen';
import type { RoleStackParamList } from './roleNavigation';

const Stack = createNativeStackNavigator<RoleStackParamList>();

export default function ProducerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={ProducerHomeScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Publications" component={ProducerPublicationsScreen} />
      <Stack.Screen name="EditPublication" component={EditPublicationScreen} />
      <Stack.Screen name="ProducerOrders" component={ProducerOrdersScreen} />
    </Stack.Navigator>
  );
}
