import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { layout, radius } from '../../theme/tokens';
import { searchByText } from '../../utils/search';
import { useContacts } from '../queries';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';

export function ContactSuggestions({
  query,
  visible,
  onPick,
}: {
  query: string;
  visible: boolean;
  onPick: (name: string) => void;
}) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const contacts = useContacts();

  const suggestions = useMemo(() => {
    const exact = query.trim().toLocaleLowerCase('az');
    if (!exact) return [];
    return searchByText(contacts.data ?? [], query, (contact) => contact.name)
      .filter((contact) => contact.name.toLocaleLowerCase('az') !== exact)
      .slice(0, 5);
  }, [query, contacts.data]);

  if (!visible || suggestions.length === 0) return null;

  return (
    <View style={styles.suggestions}>
      {suggestions.map((contact) => (
        <Pressable
          key={contact.id}
          onPress={() => onPick(contact.name)}
          style={({ pressed }) => [
            styles.suggestionItem,
            pressed && { backgroundColor: colors.surface.glassStrong },
          ]}
        >
          <Text style={type.body}>{contact.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  suggestions: {
    borderRadius: radius.md,
    backgroundColor: colors.surface.glassStrong,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    marginBottom: 10,
    overflow: 'hidden',
  },
  suggestionItem: { paddingHorizontal: 16, paddingVertical: 14 },
});
