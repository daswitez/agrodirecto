import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { colors } from '../../theme';

export type ActivityIconName =
  | 'catalog'
  | 'harvest'
  | 'target'
  | 'cart'
  | 'route'
  | 'truck';

type Props = {
  name: ActivityIconName;
  size?: number;
  color?: string;
};

export default function ActivityIcon({ name, size = 20, color = colors.olive }: Props) {
  switch (name) {
    case 'catalog':
      // Lotes/catálogo: capas apiladas
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 3L20 7L12 11L4 7L12 3Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M4 12L12 16L20 12" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M4 17L12 21L20 17" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'harvest':
      // Estado de cosecha: check dentro de círculo
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={1.8} />
          <Path d="M8.5 12.2L11 14.6L15.6 9.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'target':
      // Oportunidades: diana
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={1.8} />
          <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={1.8} />
          <Circle cx={12} cy={12} r={1} fill={color} />
        </Svg>
      );
    case 'cart':
      // Compras en curso: carrito
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={9} cy={19} r={1.6} stroke={color} strokeWidth={1.8} />
          <Circle cx={17} cy={19} r={1.6} stroke={color} strokeWidth={1.8} />
          <Path d="M4 5H6L8.3 15H18.2L20 8H7.2" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'route':
      // Rutas pendientes: pin + trayecto
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M6 20C6 20 10 15.5 10 11.5C10 9.3 8.2 7.5 6 7.5C3.8 7.5 2 9.3 2 11.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={6} cy={11.5} r={1.3} fill={color} />
          <Path d="M14 5H18.5C20 5 21 6 21 7.5C21 9 20 10 18.5 10H13.5C12 10 11 11 11 12.5C11 14 12 15 13.5 15H18" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 3.4" />
        </Svg>
      );
    case 'truck':
      // Capacidad operativa: camión
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={7} width={11} height={8} rx={1.5} stroke={color} strokeWidth={1.8} />
          <Path d="M14 10H18L20.5 12.5V15H14V10Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Circle cx={8} cy={17.5} r={1.7} stroke={color} strokeWidth={1.8} />
          <Circle cx={18} cy={17.5} r={1.7} stroke={color} strokeWidth={1.8} />
        </Svg>
      );
    default:
      return null;
  }
}
