import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Backdrop } from '@/kit/Ambient';
import { unlock, unlockStored, vaultReady } from '@/lib/vault';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, layout, radius, space, systemFont } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { OrkaLockup } from './Brand';
import { Tap } from '@/kit/Tap';

/** Pide la clave de esta vista. La clave no vive en la app: solo abre el paquete cifrado. */
export function LockScreen() {
  const { colors } = useAppTheme();
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    unlockStored().finally(() => setBusy(false));
  }, []);

  const enter = async () => {
    if (!passphrase.trim() || busy) return;
    setBusy(true);
    setError('');
    const ok = await unlock(passphrase.trim());
    setBusy(false);
    if (!ok) setError(vaultReady() ? 'Esa clave no abre la vista.' : 'Esta vista todavía no está armada.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.depthTop, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
      <Backdrop />
      <View style={{ width: '100%', maxWidth: layout.appMax, gap: space.lg }}>
        <OrkaLockup size={36} />
        <View style={{ gap: 6 }}>
          <AppText variant="title">Tu clave</AppText>
          <AppText variant="small" tone="muted">
            Los números de esta vista están cifrados. Escribe la clave para verlos en este teléfono.
          </AppText>
        </View>
        <TextInput
          value={passphrase}
          onChangeText={setPassphrase}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Clave"
          placeholderTextColor={colors.subtle}
          onSubmitEditing={enter}
          editable={!busy}
          accessibilityLabel="Clave para ver tus finanzas"
          style={{
            height: 52,
            borderRadius: radius.control,
            backgroundColor: colors.surface,
            paddingHorizontal: space.lg,
            color: colors.text,
            ...systemFont(fontFamily.medium),
            fontSize: 16,
            outlineStyle: 'none' as never,
          }}
        />
        {error ? (
          <AppText variant="small" style={{ color: colors.expense }}>
            {error}
          </AppText>
        ) : null}
        <Tap
          onPress={enter}
          disabled={busy || !passphrase.trim()}
          accessibilityLabel="Entrar"
          style={{ height: 52, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="label" style={{ color: colors.onPrimary }}>
            {busy ? 'Abriendo…' : 'Entrar'}
          </AppText>
        </Tap>
      </View>
    </View>
  );
}
