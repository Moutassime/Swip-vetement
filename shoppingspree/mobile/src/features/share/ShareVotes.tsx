import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Send, ThumbsDown, ThumbsUp } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { STRINGS } from '@/constants/strings';
import { COLORS, FONTS, GRADIENTS, RADIUS, SCREEN } from '@/constants/theme';
import { api, type ShareDetail } from '@/lib/api';
import { formatPrice } from '@/lib/format';

const REFRESH_MS = 4000;

/** Live votes from friends on a shared shortlist (they vote on the web page, no app). */
export function ShareVotes({ code }: { code: string }) {
  const [share, setShare] = useState<ShareDetail | null>(null);

  useFocusEffect(
    useCallback(() => {
      const load = () => api.shareDetail(code).then(setShare, () => undefined);
      load();
      const timer = setInterval(load, REFRESH_MS);
      return () => clearInterval(timer);
    }, [code]),
  );

  const items = [...(share?.items ?? [])].sort(
    (a, b) => b.likes - b.dislikes - (a.likes - a.dislikes),
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>{STRINGS.shareTitle}</Text>
            <Text style={styles.hint}>{STRINGS.shareHint}</Text>
            {share && (
              <Pressable
                style={styles.resend}
                onPress={() => Share.share({ message: STRINGS.shareMessage(share.url) })}
                accessibilityRole="button">
                <Send size={16} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.resendText}>{STRINGS.shareAgain}</Text>
              </Pressable>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Image source={item.image_url} style={styles.image} contentFit="cover" contentPosition="top" />
            <View style={styles.info}>
              <Text style={styles.brand} numberOfLines={1}>
                {item.brand}
              </Text>
              <Text style={styles.name} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.price}>{formatPrice(item.price, item.currency)}</Text>
            </View>
            <View style={styles.votes}>
              <View style={styles.vote}>
                <ThumbsUp size={16} color={COLORS.like} strokeWidth={2.4} />
                <Text style={styles.voteText}>{item.likes}</Text>
              </View>
              <View style={styles.vote}>
                <ThumbsDown size={16} color={COLORS.dislike} strokeWidth={2.4} />
                <Text style={styles.voteText}>{item.dislikes}</Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  list: { padding: 16, gap: 12 },
  header: { gap: 6, marginBottom: 8 },
  title: { fontSize: 26, fontFamily: FONTS.black, color: COLORS.text, letterSpacing: -0.6 },
  hint: { fontSize: 14, fontFamily: FONTS.regular, color: COLORS.textMuted },
  resend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
    experimental_backgroundImage: GRADIENTS.button,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  resendText: { color: '#FFFFFF', fontFamily: FONTS.bold },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: RADIUS.tile,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  image: { width: 56, height: 72, borderRadius: 10, backgroundColor: '#EDEDED' },
  info: { flex: 1, gap: 1 },
  brand: { fontSize: 11, fontFamily: FONTS.extrabold, letterSpacing: 1, textTransform: 'uppercase', color: COLORS.text },
  name: { fontSize: 13, fontFamily: FONTS.regular, color: COLORS.textMuted },
  price: { fontSize: 14, fontFamily: FONTS.bold, color: COLORS.text },
  votes: { gap: 6 },
  vote: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  voteText: { fontSize: 15, fontFamily: FONTS.extrabold, color: COLORS.text, minWidth: 16 },
});
