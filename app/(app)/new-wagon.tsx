import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../../src/components/ui';
import { ScreenBackground } from '../../src/components/screen';
import { useWagon } from '../../src/features/queries';
import { WagonWizard } from '../../src/features/wagonForm/wizard';
import { draftOfKind } from '../../src/offline/save';
import { useTheme } from '../../src/theme/theme';
import { layout } from '../../src/theme/tokens';

export default function NewWagonScreen() {
  const params = useLocalSearchParams<{ id?: string; draftId?: string }>();
  const id = typeof params.id === 'string' ? params.id : null;
  const existing = useWagon(id);
  const [draft] = useState(() => draftOfKind(params.draftId, 'wagon'));

  if (id) {
    if (!existing.data) return <WagonFormSkeleton />;
    return <WagonWizard key={id} wagon={existing.data} draftId={null} draftBody={null} />;
  }

  return (
    <WagonWizard
      key={draft?.id ?? 'new'}
      wagon={null}
      draftId={draft?.id ?? null}
      draftBody={draft?.body ?? null}
    />
  );
}

function WagonFormSkeleton() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScreenBackground>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg.base,
          padding: layout.screenPadding,
          paddingTop: insets.top + 8,
        }}
      >
        <BackButton />
      </View>
    </ScreenBackground>
  );
}
