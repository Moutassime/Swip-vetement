import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { ChevronLeft, LogOut } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, PAGE_TITLE, RAIL_BUTTON, SCREEN } from '@/constants/theme';
import { mediaUrl } from '@/lib/api';
import { social, type Profile } from '@/lib/social';

import { Avatar } from './Avatar';
import { FollowButton } from './FollowButton';

const MEDALS = ['🥇', '🥈', '🥉'];
const PADDING = 20;
const GAP = 4;

/** Profile in the layout of the former violet branch, with develop's black and white colours:
 * header, identity, "Ton vestiaire" (dominant style + favourite brands), then the liked pieces. */
export function ProfileView({ username }: { username?: string }) {
  const { width } = useWindowDimensions();
  const cell = (width - PADDING * 2 - GAP * 2) / 3;
  const [profile, setProfile] = useState<Profile | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (username) social.profile(username).then(setProfile, () => undefined);
      // Account gone on the server (deleted): drop the stale session, back to the login screen.
      else social.me().then(setProfile, (e) => {
        if (String(e).includes('Create an account')) social.logout();
      });
    }, [username]),
  );

  if (!profile) return <ActivityIndicator style={styles.loader} color={COLORS.text} />;

  const me = profile.is_me;
  const { headline, top_brands: brands } = profile.wardrobe;
  const pieces = `${profile.likes_count} pièce${profile.likes_count > 1 ? 's' : ''} gardée${profile.likes_count > 1 ? 's' : ''}`;

  const changeAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    const uri = result.canceled ? null : result.assets[0]?.uri;
    if (uri) setProfile(await social.setAvatar(uri));
  };
  const logout = () =>
    Alert.alert('Se déconnecter ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => social.logout() },
    ]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {!me && (
            <Pressable style={styles.iconButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Retour">
              <ChevronLeft size={24} color={COLORS.text} strokeWidth={2.4} />
            </Pressable>
          )}
          <Text style={styles.headerTitle} numberOfLines={1}>{me ? 'Profil' : profile.display_name}</Text>
          {me && (
            <Pressable style={styles.iconButton} onPress={logout} accessibilityRole="button" accessibilityLabel="Se déconnecter">
              <LogOut size={20} color={COLORS.text} strokeWidth={2.2} />
            </Pressable>
          )}
        </View>

        <View style={styles.identity}>
          <Pressable style={styles.ring} onPress={me ? changeAvatar : undefined} disabled={!me} accessibilityLabel="Changer la photo de profil">
            <Avatar person={profile} size={70} />
          </Pressable>
          <View style={styles.identityCopy}>
            <Text style={styles.identityTitle}>{me ? 'Ton vestiaire' : `Le vestiaire de ${profile.display_name}`}</Text>
            <Text style={styles.identityMeta}>{pieces}</Text>
          </View>
        </View>

        {!me && (
          <View style={styles.actions}>
            <View style={styles.flex}>
              <FollowButton person={profile} onChange={(p) => setProfile({ ...profile, ...p, friend: p.is_following && p.follows_me })} />
            </View>
            {profile.friend && (
              <Pressable style={[styles.secondary, styles.flex]} onPress={() => router.push(`/chat/${profile.username}`)} accessibilityRole="button">
                <Text style={styles.secondaryText}>Message</Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{me ? 'Ton style' : 'Son style'}</Text>
          {headline ? (
            <Text style={styles.headline}>{me ? headline : headline.replace('Tu t’habilles', 'S’habille').replace('Ton style', 'Son style')}</Text>
          ) : (
            <Text style={styles.note}>{me ? 'Like quelques pièces pour révéler ton style.' : 'Pas encore assez de likes pour révéler son style.'}</Text>
          )}
          {brands.length > 0 && (
            <View style={styles.brands}>
              <Text style={styles.sectionNote}>{me ? 'Tes marques préférées' : 'Ses marques préférées'}</Text>
              {brands.map((b, i) => (
                <View key={b.brand} style={styles.brandRow}>
                  <Text style={styles.medal}>{MEDALS[i]}</Text>
                  <Text style={styles.brandName} numberOfLines={1}>{b.brand}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {profile.reposts.length > 0 && (
          <View style={styles.plainSection}>
            <Text style={styles.plainTitle}>{me ? 'Tes republications' : 'Ses republications'}</Text>
            <View style={styles.grid}>
              {profile.reposts.map((p) => (
                <Pressable key={p.id} style={[styles.cell, { width: cell }]} onPress={() => router.push(`/product/${p.id}`)} accessibilityRole="button" accessibilityLabel={p.title}>
                  <Image source={mediaUrl(p.image_url)} style={styles.cellImage} contentFit="cover" contentPosition="top" />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.plainSection}>
          <Text style={styles.plainTitle}>{me ? 'Tes coups de cœur' : 'Ses coups de cœur'}</Text>
          {profile.likes.length ? (
            <View style={styles.grid}>
              {profile.likes.map((p) => (
                <Pressable key={p.id} style={[styles.cell, { width: cell }]} onPress={() => router.push(`/product/${p.id}`)} accessibilityRole="button" accessibilityLabel={p.title}>
                  <Image source={mediaUrl(p.image_url)} style={styles.cellImage} contentFit="cover" contentPosition="top" />
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={styles.note}>Aucun coup de cœur pour l’instant.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  flex: { flex: 1 },
  loader: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: PADDING, paddingTop: 22, paddingBottom: 28, gap: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerTitle: { ...PAGE_TITLE, flex: 1 },
  iconButton: { ...RAIL_BUTTON, backgroundColor: COLORS.surface },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ring: { padding: 3, borderRadius: 40, borderWidth: 2, borderColor: COLORS.text },
  identityCopy: { flex: 1, gap: 4 },
  identityTitle: { color: COLORS.text, fontSize: 20, fontFamily: FONTS.bold },
  identityMeta: { color: COLORS.textMuted, fontSize: 14, fontFamily: FONTS.regular },
  actions: { flexDirection: 'row', gap: 8 },
  secondary: { height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surface },
  secondaryText: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 14 },
  section: {
    padding: 18,
    gap: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontFamily: FONTS.bold },
  sectionNote: { color: COLORS.textMuted, fontSize: 12, fontFamily: FONTS.semibold, letterSpacing: 0.4 },
  headline: { color: COLORS.text, fontSize: 24, lineHeight: 29, fontFamily: FONTS.extrabold, letterSpacing: -0.5 },
  brands: { gap: 8 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  medal: { fontSize: 20 },
  brandName: { flex: 1, color: COLORS.text, fontSize: 16, fontFamily: FONTS.bold },
  plainSection: { gap: 10 },
  plainTitle: { color: COLORS.text, fontSize: 15, fontFamily: FONTS.bold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { aspectRatio: 3 / 4, borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.surface },
  cellImage: { width: '100%', height: '100%' },
  note: { color: COLORS.textMuted, fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular },
});
