import { supabase } from '../lib/supabase';
import type { PaymentStatus, PreventaOrder, ProducerOrder } from '../types/auth';

/** Etiqueta en español del estado de pago para mostrar al comprador. */
export function paymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'pending_advance': return 'Seña pendiente';
    case 'advance_paid':    return 'Seña pagada · saldo pendiente';
    case 'balance_due':     return 'Saldo pendiente';
    case 'completed':       return 'Pagado completo';
    case 'cancelled':       return 'Cancelada';
    default:                return status;
  }
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const orderService = {
  /**
   * Crea una reserva preventa con seña del 40%.
   * ATÓMICO — llama al RPC reserve_preventa que aplica FOR UPDATE sobre la
   * publicación, decrementa el stock y crea la orden en una sola transacción.
   * Elimina la race condition del insert client-side previo.
   */
  async createPreventaReservation({
    publication,
    requestedQuantityKg,
    buyerId,
  }: {
    publication: { id: string };
    requestedQuantityKg: number;
    buyerId: string;
  }): Promise<PreventaOrder> {
    const { data, error } = await supabase.rpc('reserve_preventa', {
      p_publication_id: publication.id,
      p_buyer_id:       buyerId,
      p_quantity:       requestedQuantityKg,
    });

    if (error) {
      // Traducir el mensaje de la excepción Postgres al usuario (ya en español)
      throw new Error(error.message ?? 'No se pudo crear la reserva.');
    }

    // RPC returns setof orders → Supabase client returns an array
    const order = Array.isArray(data) ? data[0] : data;
    if (!order) throw new Error('No se pudo crear la reserva.');
    return order as PreventaOrder;
  },

  /**
   * Crea una compra directa (no preventa).
   * ATÓMICO — llama al RPC reserve_direct que valida available_from <= hoy,
   * decrementa stock y crea la orden con pago completo (advance = total, balance = 0).
   */
  async createDirectReservation({
    publication,
    requestedQuantityKg,
    buyerId,
  }: {
    publication: { id: string };
    requestedQuantityKg: number;
    buyerId: string;
  }): Promise<PreventaOrder> {
    const { data, error } = await supabase.rpc('reserve_direct', {
      p_publication_id: publication.id,
      p_buyer_id:       buyerId,
      p_quantity:       requestedQuantityKg,
    });

    if (error) throw new Error(error.message ?? 'No se pudo crear la orden.');

    const order = Array.isArray(data) ? data[0] : data;
    if (!order) throw new Error('No se pudo crear la orden.');
    return order as PreventaOrder;
  },

  /**
   * SIMULADO — marca la seña como pagada (preventa).
   * Estado: pending_advance → balance_due
   */
  async payAdvance(orderId: string): Promise<PreventaOrder> {
    const { data, error } = await supabase
      .from('orders')
      .update({
        payment_status: 'balance_due' as PaymentStatus,
        advance_paid_at: new Date().toISOString(),
        updated_at:      new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*')
      .single();

    if (error) throw new Error(error.message ?? 'No se pudo registrar el pago de la seña.');
    return data as PreventaOrder;
  },

  /**
   * SIMULADO — pago completo de venta directa.
   * Estado: pending_advance → completed (sin saldo pendiente)
   */
  async payFull(orderId: string): Promise<PreventaOrder> {
    const { data, error } = await supabase
      .from('orders')
      .update({
        payment_status:  'completed' as PaymentStatus,
        advance_paid_at: new Date().toISOString(),
        balance_paid_at: new Date().toISOString(),
        updated_at:      new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*')
      .single();

    if (error) throw new Error(error.message ?? 'No se pudo registrar el pago.');
    return data as PreventaOrder;
  },

  /**
   * SIMULADO — marca el saldo como pagado.
   * Estado: balance_due → completed
   */
  async payBalance(orderId: string): Promise<PreventaOrder> {
    const { data, error } = await supabase
      .from('orders')
      .update({
        payment_status:  'completed' as PaymentStatus,
        balance_paid_at: new Date().toISOString(),
        updated_at:      new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*')
      .single();

    if (error) throw new Error(error.message ?? 'No se pudo registrar el pago del saldo.');
    return data as PreventaOrder;
  },

  /** Cuenta pedidos en estado 'open' para el productor autenticado (usa RLS). */
  async countPendingForProducer(): Promise<number> {
    const { count, error } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open');
    if (error) return 0;
    return count ?? 0;
  },

  /** Lista todos los pedidos de las publicaciones del productor. */
  async listOrdersForProducer(producerId: string): Promise<ProducerOrder[]> {
    const { data: pubs, error: pubErr } = await supabase
      .from('product_publications')
      .select('id, product_name, currency, unit_of_measure')
      .eq('producer_id', producerId)
      .is('deleted_at', null);

    if (pubErr) throw new Error(pubErr.message);
    if (!pubs?.length) return [];

    const pubIds = pubs.map((p) => p.id);
    const pubMap = new Map(pubs.map((p) => [p.id, p]));

    const { data: orders, error: ordErr } = await supabase
      .from('orders')
      .select('*')
      .in('publication_id', pubIds)
      .order('created_at', { ascending: false });

    if (ordErr) throw new Error(ordErr.message);
    if (!orders?.length) return [];

    const buyerIds = [...new Set(orders.map((o) => o.buyer_id))];
    const { data: buyers } = await supabase
      .from('profiles')
      .select('id, full_name, municipality')
      .in('id', buyerIds);

    const buyerMap = new Map((buyers ?? []).map((b) => [b.id, b]));

    return orders.map((order) => {
      const pub = pubMap.get(order.publication_id);
      const buyer = buyerMap.get(order.buyer_id);
      return {
        ...order,
        product_name: pub?.product_name ?? 'Producto',
        currency: pub?.currency ?? 'BOB',
        unit_of_measure: pub?.unit_of_measure ?? 'kg',
        buyer_name: buyer?.full_name ?? 'Comprador',
        buyer_municipality: buyer?.municipality ?? null,
      };
    }) as ProducerOrder[];
  },

  /** Confirma un pedido (open → confirmed). */
  async confirmOrder(orderId: string, actorId: string): Promise<void> {
    const { error } = await supabase.rpc('confirm_order', {
      p_order_id: orderId,
      p_actor_id: actorId,
    });
    if (error) throw new Error(error.message ?? 'No se pudo confirmar el pedido.');
  },

  /** Rechaza un pedido y restaura el stock. */
  async rejectOrder(orderId: string, actorId: string): Promise<void> {
    const { error } = await supabase.rpc('reject_order', {
      p_order_id: orderId,
      p_actor_id: actorId,
    });
    if (error) throw new Error(error.message ?? 'No se pudo rechazar el pedido.');
  },

  /**
   * Trae el pedido abierto más reciente de las publicaciones del productor.
   * Usado para armar la notificación inmediata cuando llega un nuevo pedido.
   */
  async getLatestPendingForProducer(producerId: string): Promise<{
    id: string;
    product_name: string;
    buyer_name: string;
    quantity: number;
    unit: string;
    created_at: string;
  } | null> {
    const { data: pubs } = await supabase
      .from('product_publications')
      .select('id, product_name, unit_of_measure')
      .eq('producer_id', producerId)
      .is('deleted_at', null);

    if (!pubs?.length) return null;
    const pubIds = pubs.map((p) => p.id);
    const pubMap = new Map(pubs.map((p) => [p.id, p]));

    const { data: order } = await supabase
      .from('orders')
      .select('id, publication_id, buyer_id, requested_quantity_kg, created_at')
      .eq('status', 'open')
      .in('publication_id', pubIds)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!order) return null;

    const { data: buyer } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', order.buyer_id)
      .maybeSingle();

    const pub = pubMap.get(order.publication_id);
    return {
      id:           order.id,
      product_name: pub?.product_name ?? 'Producto',
      buyer_name:   buyer?.full_name ?? 'Comprador',
      quantity:     order.requested_quantity_kg,
      unit:         pub?.unit_of_measure ?? 'kg',
      created_at:   order.created_at,
    };
  },

  /**
   * Lista todos los pedidos del comprador (preventa + directos), más recientes primero.
   * Hace un join con product_publications para traer product_name, currency y available_from.
   */
  async listMyReservations(buyerId: string): Promise<PreventaOrder[]> {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        product_publications (
          product_name,
          currency,
          unit_of_measure,
          available_from
        )
      `)
      .eq('buyer_id', buyerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message ?? 'No se pudieron cargar tus reservas.');

    // Aplanar el join para que product_name y currency queden al nivel raíz
    return ((data ?? []) as any[]).map((row) => ({
      ...row,
      product_name:    row.product_publications?.product_name ?? null,
      currency:        row.product_publications?.currency ?? 'BOB',
      unit_of_measure: row.product_publications?.unit_of_measure ?? 'kg',
      available_from:  row.available_from ?? row.product_publications?.available_from ?? null,
      product_publications: undefined,
    })) as PreventaOrder[];
  },
};
