import { Tabs } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { TabsAmbience } from '../../../src/components/ambience';
import { FloatingTabBar, Sidebar } from '../../../src/components/navigation';
import { useIsTablet } from '../../../src/hooks/useIsTablet';
import { useTheme } from '../../../src/theme/theme';
import { useI18n } from '../../../src/i18n';

export default function TabsLayout() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const isTablet = useIsTablet();
  const [activeTab, setActiveTab] = useState(0);

  const tabs = (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
      }}
      tabBar={
        isTablet
          ? () => null
          : (props) => (
              <FloatingTabBar
                state={props.state}
                navigation={{ navigate: (name: string) => props.navigation.navigate(name) }}
                onTabPress={setActiveTab}
              />
            )
      }
    > 
      <Tabs.Screen name="index" options={{ title: t.nav.kassa }} />
      <Tabs.Screen name="wagons" options={{ title: t.nav.wagons }} />
      <Tabs.Screen name="people" options={{ title: t.nav.people }} />
    </Tabs>
  );

  if (!isTablet) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
        <TabsAmbience index={activeTab} />
        {tabs}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <TabsAmbience index={activeTab} showBubbles={false} />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Sidebar onSelect={setActiveTab} />
        <View style={{ flex: 1 }}>{tabs}</View>
      </View>
    </View>
  );
}
