import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';

export default function ProductSkeletonGrid({ count = 6 }) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 850 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={styles.grid}>
      {Array.from({ length: count }).map((_, index) => (
        <Animated.View key={index} style={[styles.card, animatedStyle]}>
          <View style={styles.image} />
          <View style={styles.lineLg} />
          <View style={styles.lineSm} />
          <View style={styles.price} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 10,
  },
  card: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
    paddingBottom: 14,
  },
  image: {
    height: 160,
    backgroundColor: '#E5E7EB',
  },
  lineLg: {
    height: 14,
    width: '78%',
    backgroundColor: '#E5E7EB',
    borderRadius: 7,
    marginTop: 14,
    marginHorizontal: 12,
  },
  lineSm: {
    height: 10,
    width: '52%',
    backgroundColor: '#E5E7EB',
    borderRadius: 5,
    marginTop: 10,
    marginHorizontal: 12,
  },
  price: {
    height: 18,
    width: '62%',
    backgroundColor: '#FCA5A5',
    borderRadius: 9,
    marginTop: 14,
    marginHorizontal: 12,
  },
});
