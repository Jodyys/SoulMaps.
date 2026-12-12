import { registerRootComponent } from 'expo';
import { createElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppDialogProvider } from './components/AppDialog';
import { LanguageProvider } from './lib/i18n';

const configured = process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const App = configured ? require('./App').default : require('./Preview').default;
registerRootComponent(() => createElement(SafeAreaProvider, null, createElement(LanguageProvider, null, createElement(AppDialogProvider, null, createElement(App)))));
