import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, 
        contentStyle: { backgroundColor: '#0A0A0A' },
      }}
    >
      {/* Definiamo solo le rotte che esistono davvero nelle tue cartelle */}
      <Stack.Screen name="index" /> 
      <Stack.Screen name="Login" />
      <Stack.Screen name="CreazionePersonaggio" />
      <Stack.Screen name="menu-principale" />
    </Stack>
  );
}