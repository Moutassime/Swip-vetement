import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { ChevronLeft, LogOut } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, SCREEN } from '@/constants/theme';
import { mediaUrl } from '@/lib/api';
import { social, type Profile } from '@/lib/social';

import { Avatar } from './Avatar';
import { FollowButton } from './FollowButton';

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

  if (!profile) return <ActivityIndicator style={styles.loader} color={COLORS.text} />;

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
            <Avatar person={profile} size={86} />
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

        <View style={styles.grid}>
          {profile.likes.map((p) => (
            <Pressable key={p.id} style={styles.cell} onPress={() => router.push(`/product/${p.id}`)} accessibilityRole="button" accessibilityLabel={p.title}>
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
  screen: SCREEN,
  flex: { flex: 1 },
  loader: { flex: 1, backgroundColor: COLORS.background },
  topBar: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  topIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  username: { flex: 1, color: COLORS.text, fontFamily: FONTS.extrabold, fontSize: 20, paddingHorizontal: 6 },
  content: { paddingBottom: 30 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 6 },
  count: { alignItems: 'center', minWidth: 70 },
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
  secondary: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surface },
  secondaryText: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  cell: { width: '33%', aspectRatio: 3 / 4, backgroundColor: COLORS.surface },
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
