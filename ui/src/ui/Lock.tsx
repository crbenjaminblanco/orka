import { Ionicons } from '@expo/vector-icons';
import { fieldGlass, ink } from '@/theme/ink';
import { translate } from '@/i18n';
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
    if (!ok) setError(translate(vaultReady() ? 'lock.wrong' : 'lock.notReady'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.depthTop, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
      <Backdrop />
      <View style={{ width: '100%', maxWidth: layout.appMax, gap: space.lg }}>
        <OrkaLockup size={36} />
        <View style={{ gap: 6 }}>
          <AppText variant="title">{translate('lock.title')}</AppText>
          <AppText variant="small" tone="muted">
            {translate('lock.body')}
          </AppText>
        </View>
        {/* Como los campos de entrar: vidrio con el ícono a la izquierda. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54, paddingHorizontal: space.lg, borderRadius: 18, ...fieldGlass() }}>
          <Ionicons name="key-outline" size={18} color={ink(0.85)} />
          <TextInput
            value={passphrase}
            onChangeText={setPassphrase}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={translate('lock.placeholder')}
            placeholderTextColor={ink(0.6)}
            onSubmitEditing={enter}
            editable={!busy}
            accessibilityLabel={translate('lock.label')}
            style={{
              flex: 1,
              minWidth: 0,
              height: 54,
              color: colors.text,
              ...systemFont(fontFamily.medium),
              fontSize: 16,
              outlineStyle: 'none' as never,
            }}
          />
        </View>
        {error ? (
          <AppText variant="small" style={{ color: colors.expense }}>
            {error}
          </AppText>
        ) : null}
        <Tap
          onPress={enter}
          disabled={busy || !passphrase.trim()}
          accessibilityLabel={translate('lock.enter')}
          style={{ height: 52, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="label" style={{ color: colors.onPrimary }}>
            {translate(busy ? 'lock.opening' : 'lock.enter')}
          </AppText>
        </Tap>
      </View>
    </View>
  );
}
