import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/constants/theme';
import { mediaUrl } from '@/lib/api';
import type { Person } from '@/lib/social';

/** Profile photo, or the first letter of the username on a grey disc. */
export function Avatar({ person, size = 44 }: { person: Pick<Person, 'username' | 'avatar_url'>; size?: number }) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (person.avatar_url) {
    return <Image source={mediaUrl(person.avatar_url)} style={[styles.base, box]} contentFit="cover" />;
  }
  return (
    <View style={[styles.base, styles.letterBox, box]}>
      <Text style={[styles.letter, { fontSize: size * 0.42 }]}>{person.username.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: COLORS.surface },
  letterBox: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  letter: { color: COLORS.text, fontFamily: FONTS.bold },
});
