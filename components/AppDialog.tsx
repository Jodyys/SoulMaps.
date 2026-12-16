import { createContext, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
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

export function useAppDialog() {
  return useContext(DialogContext);
}

export function AppDialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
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
              <Text style={s.title}>{dialog.title}</Text>
              <Text style={s.message}>{dialog.message}</Text>
              <View style={s.actions}>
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
                    {dialog.confirmLabel || (isConfirm ? 'Continue' : 'OK')}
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
    backgroundColor: 'rgba(25, 24, 22, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: palette.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
    alignItems: 'center',
    shadowColor: '#191816',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 14,
  },
  title: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  message: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 20,
  },
  btn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: palette.soft,
    borderWidth: 1,
    borderColor: palette.line,
  },
  primaryBtn: {
    backgroundColor: palette.teal,
  },
  dangerBtn: {
    backgroundColor: palette.coral,
  },
  cancelText: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  primaryText: {
    color: palette.pureWhite,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
