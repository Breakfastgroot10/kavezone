import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useCheckin } from '@/lib/checkin';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export default function TabsLayout() {
  const c = useTheme();
  const { t } = useT();
  const { active } = useCheckin();
  const icon = (on: IconName, off: IconName) => ({ color, focused }: { color: string; focused: boolean }) => (
    <Ionicons name={focused ? on : off} size={24} color={color} />
  );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        animation: 'shift',
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.explore'), tabBarIcon: icon('compass', 'compass-outline') }} />
      <Tabs.Screen name="map" options={{ title: t('tabs.map'), tabBarIcon: icon('map', 'map-outline') }} />
      <Tabs.Screen
        name="scan"
        options={{
          title: active ? t('tabs.active') : t('tabs.scan'),
          tabBarIcon: ({ focused }) => (
            <View style={{
              width: 52, height: 52, borderRadius: 26, marginTop: -18, alignItems: 'center', justifyContent: 'center',
              backgroundColor: active ? c.star : c.accent, borderWidth: 4, borderColor: c.surface,
              shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
              transform: [{ scale: focused ? 1.06 : 1 }],
            }}>
              <Ionicons name={active ? 'checkmark-circle' : 'qr-code'} size={24} color={c.onAccent} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="news" options={{ title: t('tabs.news'), tabBarIcon: icon('newspaper', 'newspaper-outline') }} />
      <Tabs.Screen name="me" options={{ title: t('tabs.me'), tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
