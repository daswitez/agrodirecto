import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import type { UserRole } from '../../types/auth';
import { colors } from '../../theme';

type Props = {
  role: UserRole;
  size?: number;
  color?: string;
};

export default function RoleIcon({ role, size = 24, color = colors.textDark }: Props) {
  switch (role) {
    case 'producer':
      return <ProducerIcon size={size} color={color} />;
    case 'buyer':
      return <BuyerIcon size={size} color={color} />;
    case 'carrier':
      return <CarrierIcon size={size} color={color} />;
    default:
      return null;
  }
}

function ProducerIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 20V12" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M12 12C12 8.5 9.8 5.7 6 4.5C5.7 8.6 7.7 11.7 12 12Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M12 14C12 10.5 14.2 7.7 18 6.5C18.3 10.6 16.3 13.7 12 14Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M8 20H16" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function BuyerIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="9" cy="19" r="1.7" stroke={color} strokeWidth={1.8} />
      <Circle cx="17" cy="19" r="1.7" stroke={color} strokeWidth={1.8} />
      <Path d="M4 5H6L8.3 15H18.2L20 8H7.2" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function CarrierIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="7" width="11" height="8" rx="1.5" stroke={color} strokeWidth={1.8} />
      <Path d="M14 10H18L20.5 12.5V15H14V10Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Circle cx="8" cy="17.5" r="1.7" stroke={color} strokeWidth={1.8} />
      <Circle cx="18" cy="17.5" r="1.7" stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}
