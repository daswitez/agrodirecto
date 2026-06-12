// ─── Paleta canónica de AgroDirecto ──────────────────────────────────────────
export const colors = {
  // Oliva (color primario de marca)
  olive:      '#647B2A',
  oliveMid:   '#7A8B3A',
  oliveLight: '#DDE3C2',

  // Dorado (botones CTA)
  gold: '#D4A900',

  // Fondos
  bgMain:  '#F5F1E6', // fondo principal de la app
  bgCard:  '#FAF8F2', // superficie de tarjetas e ítems
  bgInput: '#ECE8DE', // fondo de inputs

  // Superficie de auth (card crema)
  cream: '#F3F1EC',

  // Bordes
  borderInput: '#D9D1C2',

  // Texto
  textDark:        '#1F1F1A',
  textMuted:       '#6B6B5E',
  textPlaceholder: '#7A7A71',
  textOnDark:      '#FAF8F2', // texto sobre fondos oscuros (olive)
  textSubtleOnDark:'#DDE3C2', // subtítulos y labels sobre fondos olive

  // Estado
  error:   '#DC2626',
  success: '#16A34A',
} as const;

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const;

export const radius = {
  sm:   6,
  md:   12,
  lg:   20,
  xl:   32,
  full: 9999,
} as const;
