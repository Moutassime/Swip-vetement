import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { ChevronLeft, LogOut } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FONTS } from '@/constants/theme';
import { mediaUrl } from '@/lib/api';
import { social, type Profile, type Wardrobe } from '@/lib/social';

import { Avatar } from './Avatar';
import { FollowButton } from './FollowButton';

// Violet profile (from the design/dark branch): the rest of the app stays black and white.
const V = {
  bg: '#0E0716',
  screen: 'linear-gradient(180deg, #2B1048 0%, #170A26 30%, #0E0716 60%, #0E0716 100%)',
  card: '#1C1029',
  border: 'rgba(255,255,255,0.12)',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.6)',
  purple: '#8B5CF6',
  pink: '#EC4899',
  yellow: '#FDE047',
  danger: '#FF8A96',
  gradient: 'linear-gradient(135deg, #8B5CF6, #EC4899)',
  ring: 'linear-gradient(135deg, #FDE047, #EC4899, #8B5CF6)',
};
const COLORS = { text: V.text, textMuted: V.muted, surface: V.card, border: V.border, danger: V.danger };
const MEDALS = ['🥇', '🥈', '🥉'];

/** "Ton vestiaire": the headline, style bars, top 3 brands and colours, Deezer-recap style. */
function WardrobeCard({ wardrobe, isMe }: { wardrobe: Wardrobe; isMe: boolean }) {
  if (!wardrobe.styles.length) {
    return (
      <View style={styles.wardrobe}>
        <Text style={styles.wardrobeKicker}>{isMe ? 'TON VESTIAIRE' : 'SON VESTIAIRE'}</Text>
        <Text style={styles.wardrobeEmpty}>Like quelques pièces pour révéler {isMe ? 'ton' : 'son'} style.</Text>
      </View>
    );
  }
  return (
    <View style={styles.wardrobe}>
      <Text style={styles.wardrobeKicker}>{isMe ? 'TON VESTIAIRE' : 'SON VESTIAIRE'}</Text>
      {wardrobe.headline && (
        <Text style={styles.headline}>{isMe ? wardrobe.headline : wardrobe.headline.replace('Tu t’habilles', 'S’habille').replace('Ton style', 'Son style')}</Text>
      )}
      <View style={styles.bars}>
        {wardrobe.styles.map((s) => (
          <View key={s.label} style={styles.barRow}>
            <View style={styles.barLabels}>
              <Text style={styles.barName}>{s.label}</Text>
              <Text style={styles.barValue}>{s.percentage} %</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${s.percentage}%` }]} />
            </View>
          </View>
        ))}
      </View>
      {wardrobe.top_brands.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.blockTitle}>Marques les plus likées</Text>
          {wardrobe.top_brands.map((b, i) => (
            <View key={b.brand} style={styles.brandRow}>
              <Text style={styles.medal}>{MEDALS[i]}</Text>
              <Text style={styles.brandName} numberOfLines={1}>{b.brand}</Text>
              <Text style={styles.brandLikes}>{b.likes} like{b.likes > 1 ? 's' : ''}</Text>
            </View>
          ))}
        </View>
      )}
      {wardrobe.colors.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.blockTitle}>Couleurs préférées</Text>
          <View style={styles.chips}>
            {wardrobe.colors.map((c) => (
              <Text key={c.label} style={styles.chip}>{`${c.label} · ${c.percentage} %`}</Text>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

function Count({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.count}>
      <Text style={styles.countValue}>{value}</Text>
      <Text style={styles.countLabel}>{label}</Text>
    </View>
  );
}

/** Instagram-like profile: avatar, counts, bio, actions, then the grid of liked pieces. */
export function ProfileView({ username }: { username?: string }) {
  const { width } = useWindowDimensions();
  const gridCellWidth = (width - 4) / 3;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (username) social.profile(username).then(setProfile, () => undefined);
      // Account gone on the server (deleted): drop the stale session, back to the login screen.
      else social.me().then(setProfile, (e) => {
        if (String(e).includes('Create an account')) social.logout();
      });
    }, [username]),
  );

  if (!profile) return <ActivityIndicator style={styles.loader} color={V.yellow} />;

  const startEdit = () => {
    setName(profile.display_name);
    setBio(profile.bio);
    setEditing(true);
  };
  const saveEdit = async () => {
    setProfile(await social.editProfile({ display_name: name, bio }));
    setEditing(false);
  };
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
      <View style={styles.topBar}>
        {!profile.is_me && (
          <Pressable onPress={() => router.back()} style={styles.topIcon} accessibilityRole="button" accessibilityLabel="Retour">
            <ChevronLeft size={26} color={COLORS.text} strokeWidth={2.4} />
          </Pressable>
        )}
        <Text style={styles.username}>{profile.username}</Text>
        {profile.is_me && (
          <Pressable onPress={logout} style={styles.topIcon} accessibilityRole="button" accessibilityLabel="Se déconnecter">
            <LogOut size={22} color={COLORS.text} strokeWidth={2.1} />
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Pressable onPress={profile.is_me ? changeAvatar : undefined} disabled={!profile.is_me} accessibilityLabel="Changer la photo de profil">
            <View style={styles.ring}>
              <Avatar person={profile} size={80} />
            </View>
          </Pressable>
          <Count value={profile.likes_count} label="Likes" />
          <Count value={profile.followers} label="Abonnés" />
          <Count value={profile.following} label="Abonnements" />
        </View>

        {editing ? (
          <View style={styles.edit}>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nom affiché" placeholderTextColor={COLORS.textMuted} maxLength={50} />
            <TextInput style={[styles.input, styles.bioInput]} value={bio} onChangeText={setBio} placeholder="Bio" placeholderTextColor={COLORS.textMuted} maxLength={150} multiline />
          </View>
        ) : (
          <View style={styles.identity}>
            <Text style={styles.displayName}>{profile.display_name}</Text>
            {!!profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
          </View>
        )}

        <View style={styles.actions}>
          {profile.is_me ? (
            <Pressable style={styles.secondary} onPress={editing ? saveEdit : startEdit} accessibilityRole="button">
              <Text style={styles.secondaryText}>{editing ? 'Enregistrer' : 'Modifier le profil'}</Text>
            </Pressable>
          ) : (
            <>
              <View style={styles.flex}>
                <FollowButton person={profile} onChange={(p) => setProfile({ ...profile, ...p, friend: p.is_following && p.follows_me })} />
              </View>
              {profile.friend && (
                <Pressable style={[styles.secondary, styles.flex]} onPress={() => router.push(`/chat/${profile.username}`)} accessibilityRole="button">
                  <Text style={styles.secondaryText}>Message</Text>
                </Pressable>
              )}
            </>
          )}
        </View>

        <WardrobeCard wardrobe={profile.wardrobe} isMe={profile.is_me} />

        <Text style={styles.gridTitle}>{profile.is_me ? 'Tes coups de cœur' : 'Ses coups de cœur'}</Text>
        <View style={styles.grid}>
          {profile.likes.map((p) => (
            <Pressable key={p.id} style={[styles.cell, { width: gridCellWidth }]} onPress={() => router.push(`/product/${p.id}`)} accessibilityRole="button" accessibilityLabel={p.title}>
              <Image source={mediaUrl(p.image_url)} style={styles.cellImage} contentFit="cover" contentPosition="top" />
            </Pressable>
          ))}
        </View>
        {profile.likes.length === 0 && <Text style={styles.empty}>Aucun like pour l’instant.</Text>}
        {profile.is_me && (
          <Pressable style={styles.logout} onPress={logout} accessibilityRole="button">
            <LogOut size={18} color={COLORS.danger} strokeWidth={2.2} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: V.bg, experimental_backgroundImage: V.screen },
  flex: { flex: 1 },
  loader: { flex: 1, backgroundColor: V.bg },
  topBar: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  topIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  username: { flex: 1, color: COLORS.text, fontFamily: FONTS.extrabold, fontSize: 20, paddingHorizontal: 6 },
  content: { paddingBottom: 30 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 6 },
  ring: { padding: 3, borderRadius: 46, experimental_backgroundImage: V.ring },
  count: { alignItems: 'center', minWidth: 62 },
  countValue: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 18 },
  countLabel: { color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: 13 },
  identity: { paddingHorizontal: 20, paddingTop: 12, gap: 3 },
  displayName: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 15 },
  bio: { color: COLORS.text, fontFamily: FONTS.regular, fontSize: 14, lineHeight: 19 },
  edit: { paddingHorizontal: 20, paddingTop: 12, gap: 8 },
  input: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  bioInput: { minHeight: 70, paddingTop: 10, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 14 },
  secondary: { flex: 1, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', experimental_backgroundImage: V.gradient },
  secondaryText: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 14 },
  wardrobe: {
    marginHorizontal: 16,
    marginBottom: 22,
    padding: 18,
    gap: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: V.border,
    backgroundColor: V.card,
  },
  wardrobeKicker: { color: V.yellow, fontFamily: FONTS.bold, fontSize: 11, letterSpacing: 1.6 },
  wardrobeEmpty: { color: V.muted, fontFamily: FONTS.medium, fontSize: 14, lineHeight: 20 },
  headline: { color: V.text, fontFamily: FONTS.extrabold, fontSize: 24, lineHeight: 29, letterSpacing: -0.5 },
  bars: { gap: 10 },
  barRow: { gap: 5 },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  barName: { color: V.text, fontFamily: FONTS.semibold, fontSize: 14, textTransform: 'capitalize' },
  barValue: { color: V.muted, fontFamily: FONTS.medium, fontSize: 13 },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, experimental_backgroundImage: V.gradient },
  block: { gap: 8, paddingTop: 4 },
  blockTitle: { color: V.muted, fontFamily: FONTS.semibold, fontSize: 12, letterSpacing: 0.4 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  medal: { fontSize: 20 },
  brandName: { flex: 1, color: V.text, fontFamily: FONTS.bold, fontSize: 16 },
  brandLikes: { color: V.pink, fontFamily: FONTS.semibold, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    color: V.text,
    fontFamily: FONTS.medium,
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  gridTitle: { color: V.text, fontFamily: FONTS.bold, fontSize: 16, paddingHorizontal: 20, paddingBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  cell: { aspectRatio: 3 / 4, backgroundColor: COLORS.surface },
  cellImage: { width: '100%', height: '100%' },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    marginHorizontal: 20,
    marginTop: 28,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoutText: { color: COLORS.danger, fontFamily: FONTS.bold, fontSize: 15 },
  empty: { color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: 14, textAlign: 'center', marginTop: 30 },
});
