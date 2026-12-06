import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ElasticScrollView } from '../../src/components/elasticScrollView';
import { ScreenBackground } from '../../src/components/screen';
import { BackButton, EmptyText, LoadingView, SearchInput } from '../../src/components/ui';
import { usePullToRefresh } from '../../src/features/refresh';
import { SwipeableWagon, useWagonsData } from '../../src/features/wagonList';
import { useI18n } from '../../src/i18n';
import { useTheme } from '../../src/theme/theme';
import { font, layout, spacing } from '../../src/theme/tokens';

export default function WagonArchiveScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const refresh = usePullToRefresh();
  const { wagons, all, list, changed, query, setQuery, editWagon, moveWagon, toggleArchive } =
    useWagonsData('closed');

  return (
    <ScreenBackground>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <ElasticScrollView
          style={{ flex: 1 }}
          {...refresh}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: layout.screenPadding,
            paddingTop: 8,
            paddingBottom: insets.bottom + 32,
            gap: spacing.cardGap + 2,
            maxWidth: 640,
            width: '100%',
            alignSelf: 'center',
            flexGrow: 1,
          }}
        >
          <BackButton />
          <View style={{ marginBottom: 4 }}>
            <Text style={type.screenTitle}>{t.wagons.archiveTitle}</Text>
            <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
              {query.trim()
                ? t.common.resultCount(list.length)
                : t.wagons.archivedCount(all.length)}
            </Text>
          </View>

          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.wagons.searchPlaceholder}
          />

          {wagons.isLoading ? (
            <LoadingView />
          ) : list.length === 0 ? (
            <EmptyText text={query.trim() ? t.wagons.noResults : t.wagons.archiveEmpty} />
          ) : (
            list.map((wagon) => (
              <SwipeableWagon
                key={wagon.id}
                wagon={wagon}
                archived
                pending={changed.has(wagon.id)}
                onToggle={toggleArchive}
                onEdit={editWagon}
                onMove={moveWagon}
              />
            ))
          )}

          {list.length > 0 ? (
            <Text
              style={{
                fontSize: 12,
                fontFamily: font.regular,
                color: colors.text.tertiary,
                textAlign: 'center',
              }}
            >
              {t.wagons.archivedHint}
            </Text>
          ) : null}
        </ElasticScrollView>
      </View>
    </ScreenBackground>
  );
}
