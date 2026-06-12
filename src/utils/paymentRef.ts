const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generatePaymentRef(): string {
  const d = new Date();
  const dateStr = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return `AGR-${dateStr}-${suffix}`;
}

export interface QRPayload {
  v: string;
  app: string;
  tipo: string;
  benef: string;
  nit: string;
  cuenta: string;
  banco: string;
  moneda: string;
  monto: number;
  glosa: string;
  ref: string;
  pedidos: number;
  exp: string;
}

export function buildQRPayload(ref: string, amount: number, orderCount: number): string {
  const payload: QRPayload = {
    v: '1.0',
    app: 'AgroDirecto',
    tipo: 'transferencia',
    benef: 'AGRODIRECTO SRL',
    nit: '374812903',
    cuenta: '10012345678901',
    banco: 'Banco Nacional Agrícola',
    moneda: 'BOB',
    monto: amount,
    glosa: `Seña pedido ${ref}`,
    ref,
    pedidos: orderCount,
    exp: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  };
  return JSON.stringify(payload);
}
