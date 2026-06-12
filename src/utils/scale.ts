import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

// Base canvas: 390×844 (iPhone 14 Pro)
export const sx = (x: number) => (x / 390) * width;
export const sy = (y: number) => (y / 844) * height;
