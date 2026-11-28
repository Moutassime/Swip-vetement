import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Search, UserPlus } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { COLORS, FONTS, GRADIENTS, PAGE_TITLE, RADIUS, SCREEN } from '@/constants/theme';
import { api, isMockMode, type ChatProfile, type Friend } from '@/lib/api';

const AVATAR_COLORS = [COLORS.magenta, COLORS.purple, COLORS.pink];
const REFRESH_MS = 5000;

const displayName = (f: ChatProfile) => f.name || f.code;

function Avatar({ friend, index }: { friend: Friend; index: number }) {
  return (
    <View style={styles.ring}>
      <View style={[styles.avatar, { backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }]}>
        <Text style={styles.avatarLetter}>{displayName(friend).slice(0, 1).toUpperCase()}</Text>
      </View>
    </View>
  );
}

export function FriendChats() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const [me, setMe] = useState<ChatProfile | null>(null);
  const [name, setName] = useState('');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');

  const load = useCallback(() => {
    api.friends().then(setFriends).catch(() => undefined);
  }, []);

  useFocusEffect(
    useCallback(() => {
      api
        .chatMe()
        .then((profile) => {
          setMe(profile);
          setName(profile.name ?? '');
        })
        .catch(() => undefined);
      load();
      const timer = setInterval(load, REFRESH_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  const saveName = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== me?.name) api.setChatName(trimmed).then(setMe).catch(() => undefined);
  };

  const addFriend = async () => {
    try {
      const friend = await api.addFriend(code.trim());
      setCode('');
      setAdding(false);
      load();
      Alert.alert('Ami ajouté', `Tu peux maintenant discuter avec ${displayName(friend)}.`);
    } catch (e) {
      Alert.alert('Impossible d’ajouter cet ami', e instanceof Error ? e.message : String(e));
    }
  };

  const visible = useMemo(
    () => friends.filter((f) => displayName(f).toLowerCase().includes(query.trim().toLowerCase())),
    [friends, query],
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <BackButton />
          <Text style={styles.title}>Chat</Text>
          <Pressable
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            onPress={() => setAdding(!adding)}
            accessibilityRole="button"
            accessibilityLabel="Ajouter un ami avec son code">
            <UserPlus size={22} color={COLORS.text} strokeWidth={2.2} />
          </Pressable>
        </View>
        {productId ? <Text style={styles.sendHint}>Choisis l’ami à qui envoyer l’article</Text> : null}
        <View style={styles.meRow}>
          <View style={styles.codePill}>
            <Text style={styles.codeLabel}>Ton code</Text>
            <Text style={styles.code} selectable>
              {isMockMode() ? 'hors ligne' : (me?.code ?? '…')}
            </Text>
          </View>
          <TextInput
            style={styles.nameInput}
            value={name}
            onChangeText={setName}
            onEndEditing={saveName}
            placeholder="Ton pseudo"
            placeholderTextColor="rgba(255,255,255,0.7)"
            accessibilityLabel="Ton pseudo"
            maxLength={30}
          />
        </View>
      </View>

      {adding ? (
        <View style={styles.search}>
          <TextInput
            style={styles.searchInput}
            value={code}
            onChangeText={setCode}
            placeholder="Code de ton ami (ex. K7M2QX)"
            placeholderTextColor="rgba(255,255,255,0.7)"
            accessibilityLabel="Code de ton ami"
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            maxLength={8}
            onSubmitEditing={addFriend}
          />
          <Pressable onPress={addFriend} disabled={!code.trim()} accessibilityRole="button" style={styles.addCta}>
            <Text style={styles.addCtaText}>Ajouter</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.search}>
          <Search size={18} color="rgba(255,255,255,0.8)" strokeWidth={2.2} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Rechercher un ami"
            placeholderTextColor="rgba(255,255,255,0.7)"
            accessibilityLabel="Rechercher un ami"
            returnKeyType="search"
          />
        </View>
      )}

      <FlatList
        data={visible}
        keyExtractor={(friend) => friend.code}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <Pressable
            style={({ pressed }) => [styles.friendRow, pressed && styles.pressed]}
            onPress={() =>
              router.push({
                pathname: '/conversation',
                params: { code: item.code, friend: displayName(item), ...(productId ? { productId } : {}) },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Conversation avec ${displayName(item)}`}>
            <Avatar friend={item} index={index} />
            <View style={styles.friendCopy}>
              <Text style={styles.friendName}>{displayName(item)}</Text>
              <Text style={styles.preview} numberOfLines={1}>
                {item.last_message ?? 'Dis bonjour 👋'}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {friends.length
              ? 'Aucun ami ne correspond à cette recherche.'
              : 'Pas encore d’amis. Donne ton code à un ami, ou ajoute le sien avec le bouton en haut.'}
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  header: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { ...PAGE_TITLE, flex: 1 },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    experimental_backgroundImage: GRADIENTS.icon,
  },
  sendHint: { color: COLORS.accent, fontSize: 14, fontFamily: FONTS.semibold },
  meRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  codePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.button,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  codeLabel: { color: COLORS.textMuted, fontSize: 11, fontFamily: FONTS.medium },
  code: { color: COLORS.accent, fontSize: 17, fontFamily: FONTS.bold, letterSpacing: 2 },
  nameInput: {
    flex: 1,
    minWidth: 0,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    fontSize: 15,
    fontFamily: FONTS.medium,
  },
  search: {
    height: 48,
    marginHorizontal: 20,
    paddingLeft: 16,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  searchInput: { flex: 1, minWidth: 0, color: COLORS.text, fontSize: 15, fontFamily: FONTS.medium, paddingVertical: 0 },
  addCta: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  addCtaText: { color: COLORS.ink, fontSize: 14, fontFamily: FONTS.bold },
  list: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 6 },
  friendRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: 20 },
  ring: { width: 56, height: 56, borderRadius: 28, padding: 3, experimental_backgroundImage: GRADIENTS.ring },
  avatar: {
    flex: 1,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { color: COLORS.text, fontSize: 18, fontFamily: FONTS.bold },
  friendCopy: { flex: 1, minWidth: 0, gap: 2 },
  friendName: { color: COLORS.text, fontSize: 16, fontFamily: FONTS.bold },
  preview: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontFamily: FONTS.regular },
  empty: {
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 38,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FONTS.regular,
  },
  pressed: { opacity: 0.78 },
});
