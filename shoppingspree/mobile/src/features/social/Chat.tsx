import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ImagePlus, Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, FONTS, SCREEN } from '@/constants/theme';
import { mediaUrl } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { social, type ChatMessage, type Profile } from '@/lib/social';

import { Avatar } from './Avatar';

// ponytail: polling every 2.5 s; switch to a WebSocket if the chat gets real traffic.
const POLL_MS = 2500;

function Bubble({ message }: { message: ChatMessage }) {
  const side = message.mine ? styles.mine : styles.theirs;
  return (
    <View style={[styles.messageRow, message.mine && styles.messageRowMine]}>
      {message.product && (
        <Pressable
          style={[styles.productCard, side]}
          onPress={() => router.push(`/product/${message.product!.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Voir ${message.product.title}`}>
          <Image source={mediaUrl(message.product.image_url)} style={styles.productImage} contentFit="cover" contentPosition="top" />
          <View style={styles.productInfo}>
            <Text style={styles.productBrand} numberOfLines={1}>{message.product.brand}</Text>
            <Text style={styles.productTitle} numberOfLines={2}>{message.product.title}</Text>
            <Text style={styles.productPrice}>{formatPrice(message.product.price, message.product.currency)}</Text>
          </View>
        </Pressable>
      )}
      {message.image_url && (
        <Image source={mediaUrl(message.image_url)} style={[styles.photo, side]} contentFit="cover" />
      )}
      {message.text && (
        <View style={[styles.bubble, message.mine ? styles.bubbleMine : styles.bubbleTheirs]}>
          <Text style={[styles.bubbleText, message.mine && styles.bubbleTextMine]}>{message.text}</Text>
        </View>
      )}
    </View>
  );
}

/** One-to-one chat with a friend: text, photos and product cards, refreshed by polling. */
export function Chat() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const [friend, setFriend] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const lastId = useRef(0);

  useEffect(() => {
    social.profile(username).then(setFriend, () => undefined);
    const poll = async () => {
      try {
        const fresh = await social.messages(username, lastId.current);
        if (fresh.length) {
          lastId.current = fresh[fresh.length - 1].id;
          setMessages((list) => [...list, ...fresh]);
        }
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur');
      }
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => clearInterval(timer);
  }, [username]);

  const append = (message: ChatMessage) => {
    lastId.current = Math.max(lastId.current, message.id);
    setMessages((list) => [...list, message]);
  };

  const sendText = async () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    try {
      append(await social.send(username, { text }));
    } catch (e) {
      setDraft(text);
      Alert.alert('Message non envoyé', e instanceof Error ? e.message : undefined);
    }
  };

  const sendPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.7 });
    const uri = result.canceled ? null : result.assets[0]?.uri;
    if (!uri) return;
    try {
      append(await social.sendPhoto(username, uri));
    } catch (e) {
      Alert.alert('Photo non envoyée', e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button" accessibilityLabel="Retour">
            <ChevronLeft size={26} color={COLORS.text} strokeWidth={2.4} />
          </Pressable>
          <Pressable style={styles.headerPerson} onPress={() => router.push(`/people/${username}`)} accessibilityRole="button">
            <Avatar person={friend ?? { username, avatar_url: null }} size={36} />
            <Text style={styles.headerName}>{friend?.display_name ?? username}</Text>
          </Pressable>
        </View>

        <FlatList
          data={[...messages].reverse()}
          inverted
          keyExtractor={(m) => String(m.id)}
          renderItem={({ item }) => <Bubble message={item} />}
          contentContainerStyle={styles.messages}
          ListFooterComponent={
            error ? <Text style={styles.notice}>{error}</Text> : messages.length === 0 ? <Text style={styles.notice}>Envoie un premier message 👋</Text> : undefined
          }
        />

        <View style={styles.composer}>
          <Pressable onPress={sendPhoto} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Envoyer une photo">
            <ImagePlus size={22} color={COLORS.text} strokeWidth={2.1} />
          </Pressable>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message…"
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={sendText}
            returnKeyType="send"
            accessibilityLabel="Message"
          />
          <Pressable
            onPress={sendText}
            disabled={!draft.trim()}
            style={[styles.iconButton, styles.sendButton, !draft.trim() && styles.disabled]}
            accessibilityRole="button"
            accessibilityLabel="Envoyer">
            <Send size={18} color={COLORS.onButton} strokeWidth={2.4} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerPerson: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerName: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 17 },
  messages: { paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  notice: { color: COLORS.textMuted, fontFamily: FONTS.regular, fontSize: 14, textAlign: 'center', marginVertical: 24 },
  messageRow: { alignItems: 'flex-start', gap: 4 },
  messageRowMine: { alignItems: 'flex-end' },
  mine: { borderBottomRightRadius: 4 },
  theirs: { borderBottomLeftRadius: 4 },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  bubbleMine: { backgroundColor: COLORS.button, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: COLORS.surface, borderBottomLeftRadius: 4 },
  bubbleText: { color: COLORS.text, fontFamily: FONTS.regular, fontSize: 15, lineHeight: 20 },
  bubbleTextMine: { color: COLORS.onButton },
  photo: { width: 220, height: 280, borderRadius: 18, backgroundColor: COLORS.surface },
  productCard: { width: 220, borderRadius: 18, overflow: 'hidden', backgroundColor: COLORS.surface },
  productImage: { width: '100%', height: 240 },
  productInfo: { padding: 12, gap: 2 },
  productBrand: { color: COLORS.textMuted, fontFamily: FONTS.bold, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  productTitle: { color: COLORS.text, fontFamily: FONTS.semibold, fontSize: 14 },
  productPrice: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 15, marginTop: 2 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendButton: { backgroundColor: COLORS.button },
  disabled: { opacity: 0.4 },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
});
