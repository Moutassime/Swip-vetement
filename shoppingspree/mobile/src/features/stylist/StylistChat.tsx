import { ArrowUp, Sparkles } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProductTile } from '@/components/ProductTile';
import { STRINGS } from '@/constants/strings';
import { COLORS, RADIUS } from '@/constants/theme';
import { api, type Product } from '@/lib/api';

type Message =
  | { id: number; from: 'user'; text: string }
  | { id: number; from: 'stylist'; text: string; products: Product[] };

function Bubble({ message }: { message: Message }) {
  if (message.from === 'user') {
    return <Text style={[styles.bubble, styles.userBubble]}>{message.text}</Text>;
  }
  return (
    <View style={styles.stylistBlock}>
      <View style={styles.stylistRow}>
        <View style={styles.avatar}>
          <Sparkles size={14} color="#FFFFFF" strokeWidth={2.4} />
        </View>
        <Text style={[styles.bubble, styles.stylistBubble]}>{message.text}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.products}>
        {message.products.map((p) => (
          <ProductTile key={p.id} product={p} />
        ))}
      </ScrollView>
    </View>
  );
}

export function StylistChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(0);
  const list = useRef<FlatList<Message>>(null);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || thinking) return;
    setInput('');
    setMessages((m) => [...m, { id: nextId.current++, from: 'user', text: message }]);
    setThinking(true);
    try {
      const answer = await api.stylist(message);
      setMessages((m) => [...m, { id: nextId.current++, from: 'stylist', text: answer.reply, products: answer.products }]);
    } catch (e) {
      const text = e instanceof Error ? e.message : STRINGS.apiError;
      setMessages((m) => [...m, { id: nextId.current++, from: 'stylist', text, products: [] }]);
    } finally {
      setThinking(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 50 : 0}>
        <View style={styles.header}>
          <Text style={styles.title}>{STRINGS.stylistTitle}</Text>
          <Text style={styles.subtitle}>{STRINGS.stylistIntro}</Text>
        </View>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          renderItem={({ item }) => <Bubble message={item} />}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={styles.suggestions}>
              {STRINGS.stylistSuggestions.map((s) => (
                <Pressable key={s} style={styles.suggestion} onPress={() => send(s)} accessibilityRole="button">
                  <Sparkles size={14} color={COLORS.accent} strokeWidth={2.2} />
                  <Text style={styles.suggestionText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          }
          ListFooterComponent={thinking ? <ActivityIndicator style={styles.thinking} color={COLORS.accent} /> : undefined}
        />
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={STRINGS.stylistPlaceholder}
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
            maxLength={500}
          />
          <Pressable
            style={[styles.send, (!input.trim() || thinking) && styles.sendDisabled]}
            onPress={() => send(input)}
            disabled={!input.trim() || thinking}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.stylistSend}>
            <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.6} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.text, letterSpacing: -0.8 },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 2 },
  list: { padding: 16, gap: 14, flexGrow: 1 },
  bubble: { fontSize: 15, lineHeight: 21, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, overflow: 'hidden' },
  userBubble: { alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: COLORS.text, color: '#FFFFFF' },
  stylistBlock: { gap: 8 },
  stylistRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  stylistBubble: { flexShrink: 1, backgroundColor: COLORS.surface, color: COLORS.text },
  products: { gap: 10, paddingLeft: 36, paddingVertical: 4, paddingRight: 8 },
  suggestions: { gap: 10, marginTop: 20 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suggestionText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  thinking: { marginTop: 8, alignSelf: 'flex-start', marginLeft: 36 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
});
