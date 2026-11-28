import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { BadgePercent, Plus, Send, Share2, Star, TrendingDown, UsersRound } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, GRADIENTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';
import { api, type Like } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { notifyPriceDrops } from '@/lib/notifications';

function LikeItem({ like }: { like: Like }) {
  const dropped = like.price_at_like !== null;
  const open = () => router.push(`/product/${like.id}`);
  return (
    <View style={styles.item}>
      <Pressable
        style={({ pressed }) => pressed && styles.pressed}
        onPress={open}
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
            <Star size={12} color={COLORS.ink} fill={COLORS.ink} />
          </View>
        )}
        {dropped && (
          <View style={[styles.badge, styles.dropBadge]}>
            <TrendingDown size={12} color={COLORS.ink} strokeWidth={2.6} />
            <Text style={styles.badgeText}>
              -{Math.round((1 - like.price / (like.price_at_like ?? like.price)) * 100)}%
            </Text>
          </View>
        )}
      </Pressable>
      <View style={styles.itemInfo}>
        <View style={styles.itemText}>
          <Text style={styles.itemTitle} numberOfLines={2}>{like.title}</Text>
          <View style={styles.priceRow}>
            <Text style={[styles.price, dropped && { color: COLORS.like }]}>
              {formatPrice(like.price, like.currency)}
            </Text>
            {dropped && like.price_at_like !== null && (
              <Text style={styles.oldPrice}>{formatPrice(like.price_at_like, like.currency)}</Text>
            )}
          </View>
        </View>
        <View style={styles.itemActions}>
          <Pressable
            style={({ pressed }) => [styles.buyButton, pressed && styles.pressed]}
            onPress={open}
            accessibilityRole="button">
            <Text style={styles.buyText}>{STRINGS.buy}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.sendButton, pressed && styles.pressed]}
            onPress={() => router.push({ pathname: '/(tabs)/chat', params: { productId: String(like.id) } })}
            accessibilityRole="button"
            accessibilityLabel={`Envoyer ${like.title} à un ami`}>
            <Send size={18} color={COLORS.ink} strokeWidth={2.4} />
          </Pressable>
        </View>
      </View>
    </View>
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
          <Text style={styles.title}>{STRINGS.likesTitle}</Text>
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
                <Share2 size={16} color={COLORS.text} strokeWidth={2.4} />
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
            <Pressable style={styles.empty} onPress={() => router.navigate('/')} accessibilityRole="button">
              <View style={styles.emptyIcon}>
                <Plus size={22} color={COLORS.text} strokeWidth={2.4} />
              </View>
              <Text style={styles.emptyText}>{STRINGS.likesEmpty}</Text>
            </Pressable>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  header: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 4, gap: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: PAGE_TITLE,
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    experimental_backgroundImage: GRADIENTS.icon,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  shareText: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 14 },
  votesButton: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  votesText: { color: COLORS.accent, fontFamily: FONTS.bold, fontSize: 13 },
  subRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { fontSize: 14, fontFamily: FONTS.regular, color: 'rgba(255,255,255,0.85)' },
  demo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  demoText: { fontSize: 13, color: COLORS.textMuted, fontFamily: FONTS.semibold },
  dropBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(43,227,139,0.14)',
  },
  dropBannerText: { color: COLORS.like, fontFamily: FONTS.bold, fontSize: 14 },
  list: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 14 },
  row: { gap: 14 },
  item: {
    flex: 1,
    maxWidth: '50%',
    borderRadius: RADIUS.tile,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  pressed: { opacity: 0.85 },
  image: { width: '100%', height: 210, backgroundColor: '#EDEDED' },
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
  superBadge: { left: 10, backgroundColor: COLORS.accent },
  dropBadge: { right: 10, backgroundColor: COLORS.like },
  badgeText: { color: COLORS.ink, fontSize: 12, fontFamily: FONTS.extrabold },
  itemInfo: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 8 },
  itemText: { gap: 2 },
  itemTitle: { fontSize: 14, lineHeight: 17, fontFamily: FONTS.bold, color: COLORS.text },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  price: { fontSize: 13, fontFamily: FONTS.semibold, color: COLORS.accent },
  oldPrice: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.textMuted, textDecorationLine: 'line-through' },
  itemActions: { flexDirection: 'row', gap: 8 },
  buyButton: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    experimental_backgroundImage: GRADIENTS.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyText: { color: COLORS.text, fontSize: 14, fontFamily: FONTS.bold },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 40,
    padding: 24,
    minHeight: 280,
    borderRadius: RADIUS.tile,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.3)',
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.glass,
  },
  emptyText: { textAlign: 'center', fontSize: 14, lineHeight: 20, fontFamily: FONTS.semibold, color: 'rgba(255,255,255,0.85)' },
});
