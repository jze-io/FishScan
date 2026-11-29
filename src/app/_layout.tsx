import { useEffect } from 'react';
import { Pressable } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { prewarmModel } from '../lib/model';
import { colors } from '../theme';

export default function RootLayout() {
  useEffect(() => {
    // Start fetching the model weights in the background right away so the
    // first scan does not have to wait for them.
    prewarmModel();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'FishScan',
            headerRight: () => (
              <Pressable
                onPress={() => router.push('/history')}
                hitSlop={12}
                accessibilityLabel="Scan history"
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, marginRight: 4 })}
              >
                <Ionicons name="time-outline" size={23} color="#FFFFFF" />
              </Pressable>
            ),
          }}
        />
        <Stack.Screen
          name="scan"
          options={{ title: 'Scan a fish', headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen name="result" options={{ title: 'Identification result' }} />
        <Stack.Screen name="history" options={{ title: 'Scan history' }} />
        <Stack.Screen name="fish/[id]" options={{ title: 'Species profile' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
