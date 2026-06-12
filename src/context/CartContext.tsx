import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItem, CartGroup } from '../types/cart';

const CART_STORAGE_KEY = '@agro_cart_v1';

interface CartContextValue {
  items: CartItem[];
  groupedByProducer: CartGroup[];
  itemCount: number;
  total: number;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  isInCart: (id: string) => boolean;
  getItem: (id: string) => CartItem | undefined;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .then((raw) => {
        if (raw) setItems(JSON.parse(raw));
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items, hydrated]);

  const groupedByProducer = useMemo<CartGroup[]>(() => {
    const map = new Map<string, CartGroup>();
    for (const item of items) {
      let group = map.get(item.producer_id);
      if (!group) {
        group = { producer_id: item.producer_id, producer_name: item.producer_name, items: [], subtotal: 0 };
        map.set(item.producer_id, group);
      }
      group.items.push(item);
      group.subtotal += item.unit_price * item.quantity;
    }
    return Array.from(map.values());
  }, [items]);

  const itemCount = items.length;

  const total = useMemo(() => items.reduce((acc, i) => acc + i.unit_price * i.quantity, 0), [items]);

  function addItem(incoming: Omit<CartItem, 'quantity'> & { quantity?: number }) {
    const qty = incoming.quantity ?? 1;
    setItems((prev) => {
      const existing = prev.find((i) => i.id === incoming.id);
      if (existing) {
        return prev.map((i) =>
          i.id === incoming.id
            ? { ...i, quantity: Math.min(i.quantity + qty, i.stock) }
            : i,
        );
      }
      const { quantity: _q, ...rest } = incoming as CartItem;
      return [...prev, { ...rest, quantity: Math.min(qty, incoming.stock) }];
    });
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function updateQuantity(id: string, quantity: number) {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: Math.min(quantity, i.stock) } : i)),
    );
  }

  function clearCart() {
    setItems([]);
  }

  function isInCart(id: string) {
    return items.some((i) => i.id === id);
  }

  function getItem(id: string) {
    return items.find((i) => i.id === id);
  }

  return (
    <CartContext.Provider
      value={{ items, groupedByProducer, itemCount, total, addItem, removeItem, updateQuantity, clearCart, isInCart, getItem }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider');
  return ctx;
}
