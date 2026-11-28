import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Send, Shirt } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, FONTS, GLASS_BUTTON, GRADIENTS, SCREEN } from '@/constants/theme';
import { api, mediaUrl, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

type Message = { id: number; mine: boolean; text: string };

const INITIAL_MESSAGES: Message[] = [
  { id: 1, mine: true, text: "J'ai trouvé quelques pièces, tu me dis ce que t'en penses ?" },
  { id: 2, mine: false, text: "Celui-là est vraiment cool, tu l'as trouvé où ?" },
  { id: 3, mine: true, text: 'Je te partage la fiche juste au-dessus.' },
];

export default function ConversationScreen() {
  const params = useLocalSearchParams<{ friend?: string; productId?: string }>();
  const friend = typeof params.friend === 'string' ? params.friend : 'Inès';
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [product, setProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const list = useRef<ScrollViewInstance | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const loadProduct = async () => {
      try {
        if (params.productId) {
          setProduct(await api.product(Number(params.productId)));
        } else {
          setProduct((await api.likes())[0] ?? null);
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [params.productId]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [...current, { id: Date.now(), mine: true, text }]);
    setDraft('');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Retour aux conversations">
            <ChevronLeft size={24} color={COLORS.text} strokeWidth={2.4} />
          </Pressable>
          <View style={styles.ring}>
            <View style={styles.avatar}><Text style={styles.avatarLetter}>{friend.slice(0, 1).toUpperCase()}</Text></View>
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.friendName}>{friend}</Text>
            <Text style={styles.status}>en ligne</Text>
          </View>
        </View>

        <ScrollView
          ref={list}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}>
          {product ? (
            <View style={styles.productRow}>
              <Pressable
                style={styles.productCard}
                onPress={() => router.push(`/product/${product.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`Voir ${product.title}`}>
                <Image
                  source={mediaUrl(product.image_url)}
                  style={styles.productImage}
                  contentFit="cover"
                  contentPosition="top"
                  accessibilityLabel={product.title}
                />
                <View style={styles.productInfo}>
                  <View style={styles.productHeading}>
                    <Text style={styles.productTitle} numberOfLines={2}>{product.title}</Text>
                    <Text style={styles.productPrice}>{formatPrice(product.price, product.currency)}</Text>
                  </View>
                  <View style={styles.productLink}>
                    <Text style={styles.productLinkText}>Voir l’article</Text>
                  </View>
                </View>
              </Pressable>
            </View>
          ) : loading ? (
            <ActivityIndicator color={COLORS.accent} style={styles.loader} />
          ) : (
            <Text style={styles.emptyHint}>Ajoute un article depuis tes coups de cœur pour lancer la discussion.</Text>
          )}
          {messages.map((message) => (
            <View key={message.id} style={[styles.messageRow, message.mine ? styles.mineRow : styles.friendRow]}>
              <View style={[styles.messageBubble, message.mine ? styles.mineBubble : styles.friendBubble]}>
                <Text style={styles.messageText}>{message.text}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 26) }]}>
          <Pressable
            style={styles.shareButton}
            onPress={() => router.push('/(tabs)/likes')}
            accessibilityRole="button"
            accessibilityLabel="Choisir un article à partager">
            <Shirt size={20} color={COLORS.ink} strokeWidth={2.2} />
          </Pressable>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message…"
            placeholderTextColor="rgba(255,255,255,0.7)"
            accessibilityLabel="Message"
            returnKeyType="send"
            onSubmitEditing={send}
            maxLength={500}
          />
          <Pressable
            style={[styles.sendButton, !draft.trim() && styles.sendDisabled]}
            onPress={send}
            disabled={!draft.trim()}
            accessibilityRole="button"
            accessibilityLabel="Envoyer le message">
            <Send size={20} color={COLORS.text} strokeWidth={2.4} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: SCREEN,
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  backButton: GLASS_BUTTON,
  ring: { width: 44, height: 44, borderRadius: 22, padding: 2, experimental_backgroundImage: GRADIENTS.ring },
  avatar: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#3A1478',
    backgroundColor: COLORS.magenta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { color: COLORS.text, fontSize: 16, fontFamily: FONTS.bold },
  headerCopy: {},
  friendName: { color: COLORS.text, fontSize: 17, fontFamily: FONTS.bold },
  status: { color: COLORS.like, fontSize: 13, fontFamily: FONTS.regular },
  messages: { flexGrow: 1, justifyContent: 'flex-end', gap: 10, paddingHorizontal: 16, paddingVertical: 18 },
  productRow: { alignItems: 'flex-end' },
  productCard: {
    width: 220,
    overflow: 'hidden',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  productImage: { width: '100%', height: 220, backgroundColor: '#EDEDED' },
  productInfo: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 8 },
  productHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  productTitle: { flex: 1, color: COLORS.text, fontSize: 14, fontFamily: FONTS.bold },
  productPrice: { color: COLORS.accent, fontSize: 14, fontFamily: FONTS.bold },
  productLink: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    experimental_backgroundImage: GRADIENTS.icon,
  },
  productLinkText: { color: COLORS.text, fontSize: 14, fontFamily: FONTS.bold },
  loader: { marginVertical: 30 },
  emptyHint: { color: COLORS.textMuted, alignSelf: 'flex-end', maxWidth: 250, textAlign: 'right', fontSize: 14, lineHeight: 20, fontFamily: FONTS.regular },
  messageRow: { flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  friendRow: { justifyContent: 'flex-start' },
  messageBubble: { maxWidth: 260, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  mineBubble: { experimental_backgroundImage: 'linear-gradient(90deg, #833AB4, #E1306C)', borderBottomRightRadius: 6 },
  friendBubble: { backgroundColor: 'rgba(255,255,255,0.14)', borderBottomLeftRadius: 6 },
  messageText: { color: COLORS.text, fontSize: 15, lineHeight: 20, fontFamily: FONTS.regular },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  shareButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.accent },
  input: {
    flex: 1,
    minWidth: 0,
    height: 48,
    color: COLORS.text,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 24,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: FONTS.medium,
  },
  sendButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', experimental_backgroundImage: GRADIENTS.icon },
  sendDisabled: { opacity: 0.4 },
});
