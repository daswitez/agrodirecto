import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import { sx, sy } from '../../utils/scale';

const { width } = Dimensions.get('window');

type Props = {
  isReady: boolean;
  onStart: () => void;
};

export default function SplashScreen({ isReady, onStart }: Props) {
  return (
    <View style={styles.container}>
      {/* Círculo decorativo */}
      <View style={styles.decorCircle} />

      {/* Logo */}
      <View style={styles.logoWrapper}>
        <View style={styles.logoCircle}>
          <View style={styles.leafGreen} />
          <View style={styles.leafGold} />
        </View>
      </View>

      {/* Texto */}
      <View style={[styles.textBlock, { top: sy(450) }]}>
        <Text style={styles.appName}>AgroDirecto</Text>
        <Text style={styles.tagline}>Cultiva datos. Mejora decisiones.</Text>
      </View>

      {/* Botón */}
      <View style={[styles.btnWrapper, { top: sy(736) }]}>
        <Pressable
          style={[styles.button, !isReady && styles.buttonLoading]}
          onPress={onStart}
          disabled={!isReady}
        >
          <Text style={styles.buttonText}>
            {isReady ? 'Empezar' : 'Cargando...'}
          </Text>
        </Pressable>
      </View>

      {/* Safe area top padding */}
      <View style={styles.safeAreaTop} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#7A8B3A',
  },

  safeAreaTop: {
    height: Platform.OS === 'ios' ? 44 : 0,
  },

  decorCircle: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(250, 248, 242, 0.10)',
    bottom: sy(44),
    left: -70,
  },

  logoWrapper: {
    position: 'absolute',
    top: sy(284),
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  logoCircle: {
    width: sx(116),
    height: sx(116),
    borderRadius: sx(58),
    backgroundColor: '#FAF8F2',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leafGreen: {
    position: 'absolute',
    width: sx(64),
    height: sx(88),
    borderRadius: sx(32),
    backgroundColor: '#5E6F2C',
    top: sx(8),
    right: sx(16),
    transform: [{ rotate: '-20deg' }],
    opacity: 0.92,
  },
  leafGold: {
    position: 'absolute',
    width: sx(52),
    height: sx(80),
    borderRadius: sx(26),
    backgroundColor: '#D4A900',
    bottom: sx(8),
    left: sx(16),
    transform: [{ rotate: '15deg' }],
    opacity: 0.85,
  },

  textBlock: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  appName: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FAF8F2',
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    color: '#F5F1E6',
    textAlign: 'center',
    marginTop: 6,
  },

  btnWrapper: {
    position: 'absolute',
    left: sx(119),
    right: width - sx(119 + 152),
  },
  button: {
    height: sy(52),
    backgroundColor: '#D4A900',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLoading: {
    opacity: 0.65,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F1F1A',
  },
});
