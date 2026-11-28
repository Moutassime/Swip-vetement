import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { BadgePercent, Heart, Share2, Star, TrendingDown, UsersRound } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS } from '@/constants/theme';
import { api, type Like } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { notifyPriceDrops } from '@/lib/notifications';

function LikeItem({ like }: { like: Like }) {
  const dropped = like.price_at_like !== null;
  return (
    <Pressable
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      onPress={() => router.push(`/product/${like.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${like.brand} ${like.title}`}>
      <Image
        source={like.image_url}
        style={styles.image}
        contentFit="cover"
        contentPosition="top"
        cachePolicy="memory-disk"
      />
      {like.superliked && (
        <View style={[styles.badge, styles.superBadge]}>
          <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
        </View>
      )}
      {dropped && (
        <View style={[styles.badge, styles.dropBadge]}>
          <TrendingDown size={12} color="#FFFFFF" strokeWidth={2.6} />
          <Text style={styles.badgeText}>
            -{Math.round((1 - like.price / (like.price_at_like ?? like.price)) * 100)}%
          </Text>
        </View>
      )}
      <View style={styles.itemInfo}>
        <Text style={styles.brand} numberOfLines={1}>
          {like.brand}
        </Text>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {like.sub_category}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, dropped && { color: COLORS.like }]}>
            {formatPrice(like.price, like.currency)}
          </Text>
          {dropped && like.price_at_like !== null && (
            <Text style={styles.oldPrice}>{formatPrice(like.price_at_like, like.currency)}</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export function LikesGrid() {
  const [likes, setLikes] = useState<Like[] | null>(null);
  const [shareCode, setShareCode] = useState<string | null>(null);

  const load = useCallback(async () => {
    const list = await api.likes().catch(() => [] as Like[]);
    setLikes(list);
    return list;
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const simulateDrop = async () => {
    try {
      const drops = await api.simulatePriceDrop();
      await load();
      await notifyPriceDrops(drops);
    } catch (e) {
      Alert.alert(STRINGS.simulateDrop, e instanceof Error ? e.message : undefined);
    }
  };

  const share = async () => {
    try {
      const { code, url } = await api.share();
      const result = await Share.share({ message: STRINGS.shareMessage(url) });
      if (result.action === Share.dismissedAction) return;
      setShareCode(code);
    } catch (e) {
      Alert.alert(STRINGS.share, e instanceof Error ? e.message : undefined);
    }
  };

  const drops = likes?.filter((l) => l.price_at_like !== null).length ?? 0;
  const hasLikes = Boolean(likes && likes.length > 0);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Heart size={24} color={COLORS.accent} fill={COLORS.accent} strokeWidth={2.2} />
            <Text style={styles.title}>{STRINGS.likesTitle}</Text>
          </View>
          {hasLikes && (
            <View style={styles.headerActions}>
              {shareCode && (
                <Pressable
                  style={styles.votesButton}
                  onPress={() => router.push(`/share/${shareCode}`)}
                  accessibilityRole="button"
                  accessibilityLabel={STRINGS.shareTitle}>
                  <UsersRound size={15} color={COLORS.accent} strokeWidth={2} />
                  <Text style={styles.votesText}>Votes</Text>
                </Pressable>
              )}
              <Pressable style={styles.shareButton} onPress={share} accessibilityRole="button">
                <Share2 size={16} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.shareText}>{STRINGS.share}</Text>
              </Pressable>
            </View>
          )}
        </View>
        {hasLikes && likes && (
          <View style={styles.subRow}>
            <Text style={styles.count}>{STRINGS.likesCount(likes.length)}</Text>
            <Pressable style={styles.demo} onPress={simulateDrop} accessibilityRole="button">
              <BadgePercent size={14} color={COLORS.textMuted} strokeWidth={2.2} />
              <Text style={styles.demoText}>{STRINGS.simulateDrop}</Text>
            </Pressable>
          </View>
        )}
        {drops > 0 && (
          <View style={styles.dropBanner}>
            <TrendingDown size={16} color={COLORS.like} strokeWidth={2.6} />
            <Text style={styles.dropBannerText}>{STRINGS.priceDropTitle(drops)}</Text>
          </View>
        )}
      </View>
      <FlatList
        data={likes ?? []}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <LikeItem like={item} />}
        ListEmptyComponent={
          likes ? (
            <View style={styles.empty}>
              <Heart size={44} color={COLORS.textMuted} strokeWidth={1.6} />
              <Text style={styles.emptyText}>{STRINGS.likesEmpty}</Text>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 4, gap: 6 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.text, letterSpacing: -0.8 },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.text,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  shareText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  votesButton: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  votesText: { color: COLORS.accent, fontWeight: '700', fontSize: 13 },
  subRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { fontSize: 14, color: COLORS.textMuted },
  demo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  demoText: { fontSize: 13, color: COLORS.textMuted, fontWeight: '600' },
  dropBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(113,129,106,0.12)',
  },
  dropBannerText: { color: COLORS.like, fontWeight: '700', fontSize: 14 },
  list: { padding: 14, gap: 14 },
  row: { gap: 14 },
  item: {
    flex: 1,
    maxWidth: '50%',
    backgroundColor: 'transparent',
    borderRadius: RADIUS.tile,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.85 },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: COLORS.border },
  badge: {
    position: 'absolute',
    top: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  superBadge: { left: 10, backgroundColor: COLORS.superlike },
  dropBadge: { right: 10, backgroundColor: COLORS.like },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  itemInfo: { paddingHorizontal: 12, paddingVertical: 10, gap: 1 },
  brand: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', color: COLORS.text },
  itemTitle: { fontSize: 13, color: COLORS.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  price: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  oldPrice: { fontSize: 12, color: COLORS.textMuted, textDecorationLine: 'line-through' },
  empty: { alignItems: 'center', gap: 12, marginTop: 100, paddingHorizontal: 40 },
  emptyText: { textAlign: 'center', fontSize: 15, lineHeight: 21, color: COLORS.textMuted },
});
