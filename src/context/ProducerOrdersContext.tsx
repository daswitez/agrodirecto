import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { orderService } from '../services/orderService';
import { useAuth } from './AuthContext';

export interface OrderNotification {
  product_name: string;
  buyer_name: string;
  quantity: number;
  unit: string;
}

interface ProducerOrdersContextValue {
  pendingCount: number;
  notification: OrderNotification | null;
  refresh: () => void;
  dismissNotification: () => void;
}

const ProducerOrdersContext = createContext<ProducerOrdersContextValue>({
  pendingCount: 0,
  notification: null,
  refresh: () => {},
  dismissNotification: () => {},
});

export function ProducerOrdersProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [notification, setNotification] = useState<OrderNotification | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  // Timestamp set once on mount — orders created before this are NOT notified
  const initTimeRef = useRef<string>(new Date().toISOString());
  // Track the last order ID we already notified about to avoid duplicates
  const lastNotifiedIdRef = useRef<string | null>(null);

  const fetchCount = useCallback(async () => {
    if (profile?.role !== 'producer') {
      setPendingCount(0);
      return;
    }
    const count = await orderService.countPendingForProducer();
    setPendingCount(count);
  }, [profile?.role]);

  const checkForNewOrder = useCallback(async () => {
    if (!profile?.id || profile.role !== 'producer') return;
    const latest = await orderService.getLatestPendingForProducer(profile.id);
    if (!latest) return;
    // Only notify if this order arrived AFTER the context was mounted AND is not already shown
    if (
      latest.created_at > initTimeRef.current &&
      latest.id !== lastNotifiedIdRef.current
    ) {
      lastNotifiedIdRef.current = latest.id;
      setNotification({
        product_name: latest.product_name,
        buyer_name:   latest.buyer_name,
        quantity:     latest.quantity,
        unit:         latest.unit,
      });
    }
  }, [profile?.id, profile?.role]);

  useEffect(() => {
    if (profile?.role !== 'producer') {
      setPendingCount(0);
      return;
    }

    fetchCount();

    // Realtime: update badge and check for new-order notification
    const channel = supabase
      .channel('producer-orders-badge')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, () => {
        fetchCount();
        checkForNewOrder();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, () => {
        fetchCount();
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [profile?.role, profile?.id, fetchCount, checkForNewOrder]);

  function dismissNotification() {
    setNotification(null);
  }

  return (
    <ProducerOrdersContext.Provider value={{ pendingCount, notification, refresh: fetchCount, dismissNotification }}>
      {children}
    </ProducerOrdersContext.Provider>
  );
}

export function useProducerOrders() {
  return useContext(ProducerOrdersContext);
}
