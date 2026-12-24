import { registerRootComponent } from 'expo';
import { createElement } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppDialogProvider } from './components/AppDialog';
import { LanguageProvider } from './lib/i18n';
import { ThemeProvider } from './lib/theme';
import { handleRemoteMessage } from './lib/useNotifications';

if (Platform.OS === 'android') {
  try {
    const { getMessaging, setBackgroundMessageHandler } = require('@react-native-firebase/messaging');
    setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
      await handleRemoteMessage(remoteMessage);
    });
  } catch {}
}

const configured = process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (configured) require('./lib/tracking');
const App = configured ? require('./App').default : require('./Preview').default;
registerRootComponent(() => createElement(SafeAreaProvider, null, createElement(ThemeProvider, null, createElement(LanguageProvider, null, createElement(AppDialogProvider, null, createElement(App))))));
