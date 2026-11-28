import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { BadgePercent, Plus, Search, Send, Share2, Star, Trash2, TrendingDown, UsersRound } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, GRADIENTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';
import { api, type Like, type LikeFilters } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { notifyPriceDrops } from '@/lib/notifications';

const CATEGORY_FILTERS = [
  { value: '', label: 'Tout' },
  { value: 'Topwear', label: 'Hauts' },
  { value: 'Bottomwear', label: 'Bas' },
  { value: 'Dress', label: 'Robes' },
  { value: 'Shoes', label: 'Chaussures' },
  { value: 'Bags', label: 'Sacs' },
];

function LikeItem({ like, onRemove }: { like: Like; onRemove: () => void }) {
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
          <Pressable
            style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={`Retirer ${like.title} des favoris`}>
            <Trash2 size={16} color={COLORS.danger} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function LikesGrid() {
  const [likes, setLikes] = useState<Like[] | null>(null);
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const filters = useMemo<LikeFilters>(() => ({
    category: category || undefined,
    brand: brand.trim() || undefined,
    max_price: maxPrice ? Number(maxPrice) : undefined,
  }), [category, brand, maxPrice]);
  const load = useCallback(async (query: LikeFilters = {}) => {
    const list = await api.likes(query).catch(() => [] as Like[]);
    setLikes(list);
    return list;
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(filters);
    }, [load, filters]),
  );

  const simulateDrop = async () => {
    try {
      const drops = await api.simulatePriceDrop();
      await load(filters);
      await notifyPriceDrops(drops);
    } catch (e) {
      Alert.alert(STRINGS.simulateDrop, e instanceof Error ? e.message : undefined);
    }
  };

  const removeLike = (like: Like) => {
    Alert.alert('Retirer des favoris ?', like.title, [
      { text: 'Garder', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.removeLike(like.id);
            await load(filters);
          } catch (e) {
            Alert.alert('Suppression impossible', e instanceof Error ? e.message : undefined);
          }
        },
      },
    ]);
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
          <BackButton />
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
      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryFilters}>
          {CATEGORY_FILTERS.map((item) => (
            <Pressable
              key={item.value || 'all'}
              style={[styles.filterChip, category === item.value && styles.filterChipSelected]}
              onPress={() => setCategory(item.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: category === item.value }}>
              <Text style={[styles.filterText, category === item.value && styles.filterTextSelected]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.filterInputs}>
          <View style={styles.brandSearch}>
            <Search size={15} color={COLORS.textMuted} strokeWidth={2} />
            <TextInput
              value={brand}
              onChangeText={setBrand}
              placeholder="Marque"
              placeholderTextColor={COLORS.textMuted}
              style={styles.brandInput}
              accessibilityLabel="Filtrer par marque"
              returnKeyType="search"
            />
          </View>
          <TextInput
            value={maxPrice}
            onChangeText={(value) => setMaxPrice(value.replace(',', '.').replace(/[^\d.]/g, ''))}
            placeholder="Prix max €"
            placeholderTextColor={COLORS.textMuted}
            style={styles.priceInput}
            keyboardType="decimal-pad"
            accessibilityLabel="Filtrer par prix maximum"
          />
        </View>
      </View>
      <FlatList
        data={likes ?? []}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <LikeItem like={item} onRemove={() => removeLike(item)} />}
        ListEmptyComponent={
          likes ? (
            <Pressable style={styles.empty} onPress={() => router.navigate('/')} accessibilityRole="button">
              <View style={styles.emptyIcon}>
                <Plus size={22} color={COLORS.text} strokeWidth={2.4} />
              </View>
              <Text style={styles.emptyText}>
                {category || brand || maxPrice ? 'Aucun article ne correspond à ces filtres.' : STRINGS.likesEmpty}
              </Text>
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
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { ...PAGE_TITLE, flex: 1 },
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
  filters: { gap: 9, paddingTop: 12 },
  categoryFilters: { gap: 8, paddingHorizontal: 20 },
  filterChip: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 13, borderRadius: RADIUS.pill, backgroundColor: COLORS.glass },
  filterChipSelected: { backgroundColor: COLORS.accent },
  filterText: { color: COLORS.text, fontSize: 12, fontFamily: FONTS.semibold },
  filterTextSelected: { color: COLORS.ink, fontFamily: FONTS.bold },
  filterInputs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20 },
  brandSearch: { flex: 1, height: 40, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, borderRadius: RADIUS.button, backgroundColor: COLORS.glass },
  brandInput: { flex: 1, minWidth: 0, color: COLORS.text, fontSize: 13, fontFamily: FONTS.medium, paddingVertical: 0 },
  priceInput: { width: 106, height: 40, color: COLORS.text, fontSize: 13, fontFamily: FONTS.medium, paddingHorizontal: 12, borderRadius: RADIUS.button, backgroundColor: COLORS.glass },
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
  list: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 14 },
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
  removeButton: { width: 34, height: 44, alignItems: 'center', justifyContent: 'center' },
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
