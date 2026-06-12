import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BuyerHomeScreen from '../screens/app/BuyerHomeScreen';
import ProfileScreen from '../screens/app/ProfileScreen';
import EditProfileScreen from '../screens/app/EditProfileScreen';
import BuyerMarketplaceScreen from '../screens/app/BuyerMarketplaceScreen';
import ProductDetailScreen from '../screens/app/ProductDetailScreen';
import PreventaCheckoutScreen from '../screens/app/PreventaCheckoutScreen';
import MyReservationsScreen from '../screens/app/MyReservationsScreen';
import CartScreen from '../screens/app/CartScreen';
import CartCheckoutScreen from '../screens/app/CartCheckoutScreen';
import QRPaymentScreen from '../screens/app/QRPaymentScreen';
import type { RoleStackParamList } from './roleNavigation';

const Stack = createNativeStackNavigator<RoleStackParamList>();

export default function BuyerNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Home" component={BuyerHomeScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Marketplace" component={BuyerMarketplaceScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="PreventaCheckout" component={PreventaCheckoutScreen} />
      <Stack.Screen name="MyReservations" component={MyReservationsScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="CartCheckout" component={CartCheckoutScreen} />
      <Stack.Screen name="QRPayment" component={QRPaymentScreen} />
    </Stack.Navigator>
  );
}
