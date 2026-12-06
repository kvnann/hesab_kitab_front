import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { ElasticScrollView } from '../../../src/components/elasticScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, CircleButton } from '../../../src/components/ui';
import { DayDetailView, daySubtitle } from '../../../src/features/components';
import { useDayTransactions } from '../../../src/features/queries';
import { layout } from '../../../src/theme/tokens';
import { ScreenBackground } from '../../../src/components/screen';
import { usePullToRefresh } from '../../../src/features/refresh';
import { formatDayTitle, todayIso } from '../../../src/utils/date';
import { useTheme } from '../../../src/theme/theme';
import { useI18n } from '../../../src/i18n';

export default function DayScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string }>();
  const date = typeof params.date === 'string' ? params.date : todayIso();
  const transactions = useDayTransactions(date);
  const refresh = usePullToRefresh();

  return (
    <ScreenBackground>
    <View
      style={{ flex: 1, paddingTop: insets.top }}
    >
      <ElasticScrollView
        style={{ flex: 1 }}
        {...refresh}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: 8,
          paddingBottom: 120,
        }}
      >
      <BackButton />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <View>
          <Text style={type.screenTitle}>{formatDayTitle(date, t.dates)}</Text>
          <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
            {daySubtitle(date, transactions.data?.total ?? 0, t)}
          </Text>
        </View>
        <CircleButton
          icon="add"
          accessibilityLabel={t.operation.newTitle}
          onPress={() => router.push(`/new-operation?date=${date}`)}
        />
      </View>
      <DayDetailView date={date} />
      </ElasticScrollView>
    </View>
    </ScreenBackground>
  );
}
