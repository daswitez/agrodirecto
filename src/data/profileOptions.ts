export type SelectOption = {
  label: string;
  value: string;
};

export const DEPARTMENT_OPTIONS: SelectOption[] = [
  { label: 'Santa Cruz', value: 'Santa Cruz' },
];

export const SANTA_CRUZ_PROVINCES: SelectOption[] = [
  { label: 'Andrés Ibáñez', value: 'Andrés Ibáñez' },
  { label: 'Ángel Sandóval', value: 'Ángel Sandóval' },
  { label: 'Chiquitos', value: 'Chiquitos' },
  { label: 'Cordillera', value: 'Cordillera' },
  { label: 'Florida', value: 'Florida' },
  { label: 'Germán Busch', value: 'Germán Busch' },
  { label: 'Guarayos', value: 'Guarayos' },
  { label: 'Ichilo', value: 'Ichilo' },
  { label: 'José Miguel de Velasco', value: 'José Miguel de Velasco' },
  { label: 'Manuel María Caballero', value: 'Manuel María Caballero' },
  { label: 'Ñuflo de Chávez', value: 'Ñuflo de Chávez' },
  { label: 'Obispo Santistevan', value: 'Obispo Santistevan' },
  { label: 'Sara', value: 'Sara' },
  { label: 'Vallegrande', value: 'Vallegrande' },
  { label: 'Warnes', value: 'Warnes' },
];

export const MUNICIPALITIES_BY_PROVINCE: Record<string, SelectOption[]> = {
  'Andrés Ibáñez': [
    { label: 'Santa Cruz de la Sierra', value: 'Santa Cruz de la Sierra' },
    { label: 'Cotoca', value: 'Cotoca' },
    { label: 'El Torno', value: 'El Torno' },
    { label: 'La Guardia', value: 'La Guardia' },
    { label: 'Porongo', value: 'Porongo' },
  ],
  'Ángel Sandóval': [
    { label: 'San Matías', value: 'San Matías' },
  ],
  Chiquitos: [
    { label: 'Pailón', value: 'Pailón' },
    { label: 'Roboré', value: 'Roboré' },
    { label: 'San José de Chiquitos', value: 'San José de Chiquitos' },
  ],
  Cordillera: [
    { label: 'Boyuibe', value: 'Boyuibe' },
    { label: 'Cabezas', value: 'Cabezas' },
    { label: 'Camiri', value: 'Camiri' },
    { label: 'Charagua', value: 'Charagua' },
    { label: 'Cuevo', value: 'Cuevo' },
    { label: 'Gutiérrez', value: 'Gutiérrez' },
    { label: 'Lagunillas', value: 'Lagunillas' },
  ],
  Florida: [
    { label: 'Mairana', value: 'Mairana' },
    { label: 'Pampa Grande', value: 'Pampa Grande' },
    { label: 'Quirusillas', value: 'Quirusillas' },
    { label: 'Samaipata', value: 'Samaipata' },
  ],
  'Germán Busch': [
    { label: 'El Carmen Rivero Tórrez', value: 'El Carmen Rivero Tórrez' },
    { label: 'Puerto Quijarro', value: 'Puerto Quijarro' },
    { label: 'Puerto Suárez', value: 'Puerto Suárez' },
  ],
  Guarayos: [
    { label: 'Ascensión de Guarayos', value: 'Ascensión de Guarayos' },
    { label: 'El Puente', value: 'El Puente' },
    { label: 'Urubichá', value: 'Urubichá' },
  ],
  Ichilo: [
    { label: 'Buena Vista', value: 'Buena Vista' },
    { label: 'San Carlos', value: 'San Carlos' },
    { label: 'San Juan', value: 'San Juan' },
    { label: 'Yapacaní', value: 'Yapacaní' },
  ],
  'José Miguel de Velasco': [
    { label: 'San Antonio de Lomerío', value: 'San Antonio de Lomerío' },
    { label: 'San Ignacio de Velasco', value: 'San Ignacio de Velasco' },
    { label: 'San Miguel de Velasco', value: 'San Miguel de Velasco' },
    { label: 'San Rafael de Velasco', value: 'San Rafael de Velasco' },
  ],
  'Manuel María Caballero': [
    { label: 'Comarapa', value: 'Comarapa' },
    { label: 'Saipina', value: 'Saipina' },
  ],
  'Ñuflo de Chávez': [
    { label: 'Concepción', value: 'Concepción' },
    { label: 'Cuatro Cañadas', value: 'Cuatro Cañadas' },
    { label: 'San Antonio de Lomerío', value: 'San Antonio de Lomerío' },
    { label: 'San Javier', value: 'San Javier' },
    { label: 'San Ramón', value: 'San Ramón' },
  ],
  'Obispo Santistevan': [
    { label: 'General Saavedra', value: 'General Saavedra' },
    { label: 'Mineros', value: 'Mineros' },
    { label: 'Montero', value: 'Montero' },
    { label: 'Portachuelo', value: 'Portachuelo' },
  ],
  Sara: [
    { label: 'Colpa Bélgica', value: 'Colpa Bélgica' },
    { label: 'Fernández Alonso', value: 'Fernández Alonso' },
    { label: 'San Pedro', value: 'San Pedro' },
  ],
  Vallegrande: [
    { label: 'Moro Moro', value: 'Moro Moro' },
    { label: 'Postrervalle', value: 'Postrervalle' },
    { label: 'Pucará', value: 'Pucará' },
    { label: 'Trigal', value: 'Trigal' },
    { label: 'Vallegrande', value: 'Vallegrande' },
  ],
  Warnes: [
    { label: 'Okinawa Uno', value: 'Okinawa Uno' },
    { label: 'Warnes', value: 'Warnes' },
  ],
};

export const PRODUCTION_TYPE_OPTIONS: SelectOption[] = [
  { label: 'Arroz', value: 'Arroz' },
  { label: 'Caña de azúcar', value: 'Caña de azúcar' },
  { label: 'Girasol', value: 'Girasol' },
  { label: 'Hortalizas', value: 'Hortalizas' },
  { label: 'Maíz', value: 'Maíz' },
  { label: 'Papa', value: 'Papa' },
  { label: 'Quinua', value: 'Quinua' },
  { label: 'Sésamo', value: 'Sésamo' },
  { label: 'Sorgo', value: 'Sorgo' },
  { label: 'Soya', value: 'Soya' },
  { label: 'Trigo', value: 'Trigo' },
  { label: 'Yuca', value: 'Yuca' },
  { label: 'Frutales', value: 'Frutales' },
  { label: 'Ganadería bovina', value: 'Ganadería bovina' },
  { label: 'Avicultura', value: 'Avicultura' },
];

export const BUYER_TYPE_OPTIONS: SelectOption[] = [
  { label: 'Acopiador', value: 'Acopiador' },
  { label: 'Agroindustria', value: 'Agroindustria' },
  { label: 'Comerciante mayorista', value: 'Comerciante mayorista' },
  { label: 'Exportador', value: 'Exportador' },
  { label: 'Mercado minorista', value: 'Mercado minorista' },
  { label: 'Restaurante / hotel', value: 'Restaurante / hotel' },
  { label: 'Supermercado', value: 'Supermercado' },
  { label: 'Transformador', value: 'Transformador' },
];

export const COVERAGE_AREA_OPTIONS: SelectOption[] = [
  { label: 'Municipal', value: 'Municipal' },
  { label: 'Provincial', value: 'Provincial' },
  { label: 'Departamental', value: 'Departamental' },
  { label: 'Nacional', value: 'Nacional' },
  { label: 'Internacional', value: 'Internacional' },
];

export const UNIT_OF_MEASURE_OPTIONS: SelectOption[] = [
  { label: 'Kg', value: 'kg' },
  { label: 'Arroba', value: 'arroba' },
  { label: 'Quintal', value: 'quintal' },
  { label: 'Tonelada', value: 'tonelada' },
  { label: 'Unidad', value: 'unidad' },
  { label: 'Caja', value: 'caja' },
  { label: 'Docena', value: 'docena' },
];

export const PRODUCT_CATEGORY_OPTIONS: SelectOption[] = [
  { label: 'Verdura', value: 'verdura' },
  { label: 'Fruta', value: 'fruta' },
  { label: 'Tubérculo', value: 'tuberculo' },
  { label: 'Grano', value: 'grano' },
  { label: 'Legumbre', value: 'legumbre' },
  { label: 'Otro', value: 'otro' },
];
