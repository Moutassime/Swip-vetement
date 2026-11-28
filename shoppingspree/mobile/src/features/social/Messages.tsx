import { router, useFocusEffect } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, PAGE_TITLE, SCREEN } from '@/constants/theme';
import { social, type Conversation, type Person } from '@/lib/social';

import { Avatar } from './Avatar';
import { FollowButton } from './FollowButton';

function preview(c: Conversation): string {
  const m = c.last_message;
  if (!m) return 'Vous êtes amis : dis bonjour 👋';
  const who = m.mine ? 'Toi : ' : '';
  if (m.text) return who + m.text;
  return who + (m.product ? `a partagé ${m.product.brand}` : 'a envoyé une photo');
}

/** Friends' conversations; typing in the search bar finds people to follow instead. */
export function Messages() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Person[]>([]);

  useFocusEffect(
    useCallback(() => {
      social.conversations().then(setConversations, () => undefined);
    }, []),
  );

  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => social.search(query).then(setPeople, () => undefined), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const searching = query.trim().length > 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Text style={styles.title}>Messages</Text>
      <View style={styles.search}>
        <Search size={18} color={COLORS.textMuted} strokeWidth={2.2} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher un pseudo"
          placeholderTextColor={COLORS.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Rechercher un pseudo"
        />
      </View>

      {searching ? (
        <FlatList
          data={people}
          keyExtractor={(p) => p.username}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => router.push(`/people/${item.username}`)} accessibilityRole="button">
              <Avatar person={item} size={48} />
              <View style={styles.copy}>
                <Text style={styles.name}>{item.username}</Text>
                <Text style={styles.preview} numberOfLines={1}>{item.display_name}</Text>
              </View>
              <FollowButton person={item} onChange={(p) => setPeople((list) => list.map((x) => (x.username === p.username ? p : x)))} />
            </Pressable>
          )}
          ListEmptyComponent={<Text style={styles.empty}>Personne avec ce pseudo.</Text>}
        />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(c) => c.friend.username}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => router.push(`/chat/${item.friend.username}`)} accessibilityRole="button">
              <Avatar person={item.friend} size={52} />
              <View style={styles.copy}>
                <Text style={styles.name}>{item.friend.display_name}</Text>
                <Text style={styles.preview} numberOfLines={1}>{preview(item)}</Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              Cherche tes potes par pseudo et suivez-vous l’un l’autre pour discuter.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  title: { ...PAGE_TITLE, paddingHorizontal: 20, paddingTop: 12 },
  search: {
    height: 44,
    marginHorizontal: 20,
    marginTop: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
  },
  searchInput: { flex: 1, color: COLORS.text, fontFamily: FONTS.medium, fontSize: 15, paddingVertical: 0 },
  list: { paddingHorizontal: 20, paddingVertical: 12, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 16 },
  preview: { color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: 14 },
  empty: { color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: 15, textAlign: 'center', marginTop: 40, lineHeight: 21 },
});
