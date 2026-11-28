import { Image } from 'expo-image';
import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { RepostBurst } from '@/components/RepostBurst';
import { useRepost } from '@/components/useRepost';
import { FONTS, SCRIM } from '@/constants/theme';
import type { Product, SwipeAction } from '@/lib/api';
import { formatPrice, tagLabel } from '@/lib/format';
import { mediaUrl } from '@/lib/api';

export type TinderSwipeCardHandle = { swipe: (action: SwipeAction) => void };

type Props = {
  product: Product;
  onSwiped: (action: SwipeAction) => void;
  onOpen: () => void;
  ref?: Ref<TinderSwipeCardHandle>;
};

export const TinderSwipeCard = forwardRef<TinderSwipeCardHandle, Omit<Props, 'ref'>>(
  function TinderSwipeCard({ product, onSwiped, onOpen }, forwardedRef) {
    const position = useRef(new Animated.ValueXY()).current;
    const animating = useRef(false);
    const { width } = useWindowDimensions();
    const { tap, burst } = useRepost(product.id, onOpen);

    const animateOut = useCallback((action: SwipeAction) => {
      if (animating.current) return;
      animating.current = true;
      const target = action === 'like'
        ? { x: width * 1.35, y: 0 }
        : action === 'dislike'
          ? { x: -width * 1.35, y: 0 }
          : { x: 0, y: -width * 1.25 };
      Animated.timing(position, {
        toValue: target,
        duration: 230,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) onSwiped(action);
      });
    }, [onSwiped, position, width]);

    useImperativeHandle(forwardedRef, () => ({ swipe: animateOut }), [animateOut]);

    const responder = useMemo(() => PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 9 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.15,
      onPanResponderMove: (_, gesture) => position.setValue({ x: gesture.dx, y: gesture.dy * 0.18 }),
      onPanResponderRelease: (_, gesture) => {
        const passedThreshold = Math.abs(gesture.dx) > width * 0.24 || Math.abs(gesture.vx) > 0.72;
        if (passedThreshold) {
          animateOut(gesture.dx > 0 ? 'like' : 'dislike');
          return;
        }
        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: true,
          friction: 6,
        }).start();
      },
    }), [animateOut, position, width]);

    const animatedCard = {
      transform: [
        ...position.getTranslateTransform(),
        { rotate: position.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-13deg', '0deg', '13deg'] }) },
      ],
    };
    const likeStamp = { opacity: position.x.interpolate({ inputRange: [12, 95], outputRange: [0, 1], extrapolate: 'clamp' as const }) };
    const passStamp = { opacity: position.x.interpolate({ inputRange: [-95, -12], outputRange: [1, 0], extrapolate: 'clamp' as const }) };
    const reasons = product.reasons?.slice(0, 2).map(tagLabel) ?? [];

    return (
      <Animated.View style={[styles.card, animatedCard]} {...responder.panHandlers}>
        <Pressable style={styles.photoPressable} onPress={tap} accessibilityRole="button" accessibilityLabel={`Voir ${product.title}`} accessibilityHint="Touche deux fois pour republier">
          <Image
            source={mediaUrl(product.image_url)}
            style={styles.photo}
            contentFit="cover"
            contentPosition="top"
            cachePolicy="memory-disk"
            transition={160}
          />
          <View style={styles.scrim} />
          <Animated.View style={[styles.stamp, styles.likeStamp, likeStamp]}>
            <Text style={[styles.stampText, styles.likeText]}>J’AIME</Text>
          </Animated.View>
          <Animated.View style={[styles.stamp, styles.passStamp, passStamp]}>
            <Text style={[styles.stampText, styles.passText]}>JE PASSE</Text>
          </Animated.View>
          <View style={styles.details}>
            {typeof product.compatibility === 'number' && (
              <Text style={styles.compatibility}>{product.compatibility}% POUR TOI</Text>
            )}
            <Text style={styles.brand} numberOfLines={1}>{product.brand}</Text>
            <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
            <Text style={styles.price}>{formatPrice(product.price, product.currency)}</Text>
            {reasons.length > 0 && <Text style={styles.reasons} numberOfLines={1}>{reasons.join(' · ')}</Text>}
          </View>
          <RepostBurst count={burst} />
        </Pressable>
      </Animated.View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#E9E7E3',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  photoPressable: { flex: 1 },
  photo: { width: '100%', height: '100%', backgroundColor: '#E9E7E3' },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '52%', experimental_backgroundImage: SCRIM },
  details: { position: 'absolute', left: 20, right: 20, bottom: 28, gap: 5 },
  compatibility: { alignSelf: 'flex-start', marginBottom: 7, color: '#111111', backgroundColor: '#FFFFFF', overflow: 'hidden', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, fontFamily: FONTS.bold, fontSize: 10, letterSpacing: 0.8 },
  brand: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 13, letterSpacing: 1.4, textTransform: 'uppercase' },
  title: { color: '#FFFFFF', fontFamily: FONTS.semibold, fontSize: 17, lineHeight: 22 },
  price: { marginTop: 2, color: '#FFFFFF', fontFamily: FONTS.extrabold, fontSize: 20 },
  reasons: { marginTop: 5, color: 'rgba(255,255,255,0.84)', fontFamily: FONTS.medium, fontSize: 11 },
  stamp: { position: 'absolute', top: 110, borderWidth: 3, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 5 },
  likeStamp: { left: 20, transform: [{ rotate: '-12deg' }], borderColor: '#2B8054' },
  passStamp: { right: 20, transform: [{ rotate: '12deg' }], borderColor: '#D05A59' },
  stampText: { fontFamily: FONTS.black, fontSize: 25, letterSpacing: 1.5 },
  likeText: { color: '#2B8054' },
  passText: { color: '#D05A59' },
});
