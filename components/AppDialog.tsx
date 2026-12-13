import { createContext, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type IconName } from './AppIcon';
import { palette } from './sheet/ui';

export type DialogTone = 'info' | 'success' | 'warning' | 'danger';

export type DialogOptions = {
  title: string;
  message: string;
  tone?: DialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
};

type ShowDialog = (options: DialogOptions) => void;

const DialogContext = createContext<ShowDialog>(() => {});

const TONES: Record<DialogTone, { icon: IconName; bg: string; color: string }> = {
  info: { icon: 'information-circle-outline', bg: '#DFF5F0', color: palette.teal },
  success: { icon: 'checkmark-circle-outline', bg: '#DFF5F0', color: palette.teal },
  warning: { icon: 'alert-circle-outline', bg: '#FFF4E5', color: '#C97A2B' },
  danger: { icon: 'warning-outline', bg: '#FFF0EC', color: palette.coral },
};

export function useAppDialog() {
  return useContext(DialogContext);
}

export function AppDialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
  const tone = TONES[dialog?.tone ?? 'info'];
  const isConfirm = Boolean(dialog?.onConfirm);
  const isDanger = dialog?.tone === 'danger';

  function close() {
    setDialog(null);
  }

  function handleConfirm() {
    const action = dialog?.onConfirm;
    setDialog(null);
    action?.();
  }

  return (
    <DialogContext.Provider value={setDialog}>
      {children}
      <Modal
        visible={Boolean(dialog)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={close}
      >
        <View style={s.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          {dialog && (
            <View style={s.card} accessibilityViewIsModal>
              <View style={[s.badge, { backgroundColor: tone.bg }]}>
                <AppIcon name={tone.icon} size={24} color={tone.color} />
              </View>
              <Text style={s.title}>{dialog.title}</Text>
              <Text style={s.message}>{dialog.message}</Text>
              <View style={[s.actions, !isConfirm && s.singleAction]}>
                {isConfirm && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={close}
                    style={({ pressed }) => [s.btn, s.cancelBtn, pressed && s.pressed]}
                  >
                    <Text style={s.cancelText}>{dialog.cancelLabel || 'Cancel'}</Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={handleConfirm}
                  style={({ pressed }) => [
                    s.btn,
                    isDanger ? s.dangerBtn : s.primaryBtn,
                    pressed && s.pressed,
                  ]}
                >
                  <Text style={s.primaryText}>
                    {dialog.confirmLabel || (isConfirm ? 'Continue' : 'Got it')}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </DialogContext.Provider>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 32, 34, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: palette.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#071E20',
    shadowOpacity: 0.22,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 14,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  message: {
    color: palette.muted,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 7,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 22,
  },
  singleAction: {
    justifyContent: 'center',
  },
  btn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 15,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: palette.soft,
  },
  primaryBtn: {
    backgroundColor: palette.deep,
  },
  dangerBtn: {
    backgroundColor: palette.coral,
  },
  cancelText: {
    color: palette.deep,
    fontSize: 13.5,
    fontWeight: '800',
  },
  primaryText: {
    color: palette.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
  },
});
