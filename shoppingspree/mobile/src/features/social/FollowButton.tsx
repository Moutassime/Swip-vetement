import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { BUTTON, COLORS, FONTS } from '@/constants/theme';
import { social, type Person } from '@/lib/social';

function label(p: Person): string {
  if (p.is_following && p.follows_me) return 'Friends';
  if (p.is_following) return 'Following';
  return p.follows_me ? 'Follow back' : 'Follow';
}

/** Follow / unfollow. Following someone who follows you makes you friends (chat opens). */
export function FollowButton({ person, onChange }: { person: Person; onChange: (p: Person) => void }) {
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    setBusy(true);
    try {
      const next = person.is_following ? await social.unfollow(person.username) : await social.follow(person.username);
      onChange({ ...person, is_following: next.is_following, follows_me: next.follows_me });
    } finally {
      setBusy(false);
    }
  };
  const filled = !person.is_following;
  return (
    <Pressable
      onPress={toggle}
      disabled={busy}
      style={({ pressed }) => [styles.base, filled ? styles.filled : styles.outline, (pressed || busy) && styles.pressed]}
      accessibilityRole="button">
      <Text style={[styles.text, filled && styles.filledText]}>{label(person)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 34, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  filled: { ...BUTTON, borderRadius: 10 },
  outline: { borderWidth: 1, borderColor: COLORS.border },
  text: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 14 },
  filledText: { color: COLORS.onButton },
  pressed: { opacity: 0.75 },
});
