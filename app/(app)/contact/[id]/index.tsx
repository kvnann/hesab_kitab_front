import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { ElasticScrollView } from '../../../../src/components/elasticScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, LoadingView } from '../../../../src/components/ui';
import { ContactDetailView } from '../../../../src/features/components';
import {
  useContact,
  useContactTotals,
  useContactTransactions,
} from '../../../../src/features/queries';
import { useLoadMoreOnScroll } from '../../../../src/features/loadMore';
import { layout } from '../../../../src/theme/tokens';
import { ScreenBackground } from '../../../../src/components/screen';
import { usePullToRefresh } from '../../../../src/features/refresh';
import { ContactDraftSection, ContactPending } from '../../../../src/offline/components';

export default function ContactScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : null;
  const contact = useContact(id);
  const transactions = useContactTransactions(id);
  const totals = useContactTotals(id);
  const refresh = usePullToRefresh();
  const loadMore = useLoadMoreOnScroll(transactions);

  return (
    <ScreenBackground>
    <View
      style={{ flex: 1, paddingTop: insets.top }}
    >
      <ElasticScrollView
        style={{ flex: 1 }}
        {...refresh}
        {...loadMore}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: 8,
          paddingBottom: 120,
        }}
      >
      <BackButton />
      {contact.isLoading || !contact.data ? (
        <LoadingView />
      ) : (
        <ContactDetailView
          contact={contact.data}
          transactions={transactions.items}
          totals={totals.data}
          loadingMore={transactions.isFetchingNextPage}
          hasMore={transactions.hasNextPage}
          onAddOperation={() =>
            router.push(`/new-operation?contactName=${encodeURIComponent(contact.data.name)}`)
          }
          onOpenInfo={() => router.push(`/contact/${contact.data.id}/info`)}
          pending={
            <ContactPending
              name={contact.data.name}
              balance={contact.data.owesUs}
              align="flex-start"
            />
          }
          drafts={<ContactDraftSection name={contact.data.name} />}
        />
      )}
      </ElasticScrollView>
    </View>
    </ScreenBackground>
  );
}
