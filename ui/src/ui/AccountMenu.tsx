import { fg, fieldGlass, ink, liquid, onFg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMe } from '@/api/hooks';
import { useI18n, type Locale } from '@/i18n';
import { Avatar } from '@/kit/Rows';
import { Tap } from '@/kit/Tap';
import { AuthError } from '@/lib/cognito';
import { AUTH_ENABLED, useAuth } from '@/state/Auth';
import { useAvatarPhoto } from '@/state/AvatarPhoto';
import { Chips } from '@/kit/Buttons';
import type { MessageKey } from '@/i18n/messages';
import { useAppTheme, type ThemePref } from '@/theme/ThemeProvider';
import { fontFamily, layout, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { LANGUAGES, languageName } from '@/ui/LanguageMenu';
import { useSite } from '@/ui/useWide';

/** Contraseña de Cognito: 10+, mayúscula, minúscula y número. */
function strong(password: string) {
  return password.length >= 10 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}

/**
 * Avatar de la cuenta, el mismo en cada pestaña. Abre el menú: quién eres, contraseña y salir.
 * En local (sin Cognito) igual abre el menú, con salario y Más, porque no hay sesión que cerrar.
 */
/** Nombre de cada opción de tema: Sistema sigue al teléfono o la computadora. */
const THEME_LABEL: Record<ThemePref, MessageKey> = { system: 'account.themeSystem', light: 'account.themeLight', dark: 'account.themeDark' };

export function AccountButton({ size = 32 }: { size?: number }) {
  const me = useMe();
  const auth = useAuth();
  const { t } = useI18n();
  const { uri } = useAvatarPhoto();
  const name = me.data?.nombre ?? '';
  const initial = (name[0] || auth.email[0] || 'O').toUpperCase();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Tap onPress={() => setOpen(true)} accessibilityLabel={t('account.title')} scale={0.92} hitSlop={6}>
        <Avatar initials={initial} image={uri} size={size} />
      </Tap>
      <AccountSheet open={open} name={name} onClose={() => setOpen(false)} />
    </>
  );
}

function AccountSheet({ open, name, onClose }: { open: boolean; name: string; onClose: () => void }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { t, locale, setLocale } = useI18n();
  // En la computadora: menú desplegable bajo tu avatar, alineado al borde del contenido.
  const site = useSite();
  const { width: screenWidth } = useWindowDimensions();
  const dropRight = (screenWidth - Math.min(screenWidth, layout.siteMax)) / 2 + space.xxl;
  const auth = useAuth();
  const photo = useAvatarPhoto();
  const [changing, setChanging] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  // Cerrar sesión se confirma dentro del menú (no con window.confirm, que muchos navegadores bloquean en silencio).
  const [confirmOut, setConfirmOut] = useState(false);
  const theme = useAppTheme();
  const [previous, setPrevious] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const close = () => {
    setChanging(false);
    setLanguageOpen(false);
    setConfirmOut(false);
    setPrevious('');
    setNext('');
    setError('');
    setNote('');
    onClose();
  };

  const go = (href: Href) => {
    close();
    router.push(href);
  };

  const signOut = () => {
    setConfirmOut(false);
    close();
    auth.signOut();
  };

  const savePassword = async () => {
    if (!strong(next) || busy) return;
    setBusy(true);
    setError('');
    setNote('');
    try {
      await auth.changePassword(previous, next);
      setPrevious('');
      setNext('');
      setChanging(false);
      setNote(t('account.saved'));
    } catch (e) {
      setError(e instanceof AuthError ? e.message : t('account.saveFail'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: site ? 'flex-start' : 'flex-end' }}>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('account.close')} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: site ? 'transparent' : colors.scrim, cursor: 'default' } as object} />
        <View style={site ? { position: 'absolute', top: layout.topBar + space.sm, right: dropRight } : { alignItems: 'center' }}>
        <View
          accessibilityViewIsModal
          style={{
            width: site ? 360 : '100%',
            maxWidth: layout.appMax,
            maxHeight: '100%',
            // Vidrio líquido fuerte: se desenfoca lo de atrás, así el menú se lee sobre cualquier página.
            ...liquid('strong'),
            borderTopLeftRadius: site ? 18 : radius.sheet,
            borderTopRightRadius: site ? 18 : radius.sheet,
            borderBottomLeftRadius: site ? 18 : 0,
            borderBottomRightRadius: site ? 18 : 0,
            paddingBottom: site ? space.sm : insets.bottom + space.md,
          }}>
          {site ? null : <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10 }} />}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="heading" accessibilityRole="header" numberOfLines={1}>
                {name || t('account.title')}
              </AppText>
              <AppText variant="small" tone="muted" numberOfLines={1}>
                {AUTH_ENABLED ? auth.email || t('account.signedIn') : t('account.onDevice')}
              </AppText>
            </View>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('account.close')} hitSlop={10} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <View style={{ padding: space.lg, gap: space.sm }}>
            {note ? (
              <AppText variant="small" style={{ color: colors.income }}>
                {note}
              </AppText>
            ) : null}

            <Row icon="briefcase-outline" title={t('account.salary')} body={t('account.salaryBody')} onPress={() => go('/salary')} />
            <Row icon="ellipsis-horizontal" title={t('account.more')} body={t('account.moreBody')} onPress={() => go('/more')} />

            <AppText variant="caption" tone="muted" style={{ marginTop: space.sm }}>
              {t('account.settings')}
            </AppText>
            <Row icon="image-outline" title={t('account.photo')} body={t('account.photoBody')} onPress={photo.pick} />
            {photo.uri ? <Row icon="trash-outline" title={t('account.photoRemove')} onPress={photo.clear} /> : null}
            <View style={{ zIndex: 5 }}>
              <Row icon="language-outline" title={t('common.language')} body={languageName(locale)} onPress={() => setLanguageOpen((value) => !value)} />
              {languageOpen ? (
                // Al tocar Idioma aparecen las opciones directamente, como en Tema.
                <View style={{ paddingLeft: 36, paddingBottom: space.xs }}>
                  <Chips<Locale>
                    options={LANGUAGES.map((language) => ({ value: language.code, label: language.label }))}
                    value={locale}
                    onChange={(value) => {
                      setLanguageOpen(false);
                      setLocale(value);
                    }}
                  />
                </View>
              ) : null}
            </View>
            <View>
              <Row icon={theme.name === 'light' ? 'sunny-outline' : 'moon-outline'} title={t('account.theme')} body={t(THEME_LABEL[theme.pref])} onPress={() => setThemeOpen((value) => !value)} />
              {themeOpen ? (
                <View style={{ paddingLeft: 36, paddingBottom: space.xs }}>
                  <Chips<ThemePref>
                    options={(['system', 'light', 'dark'] as const).map((value) => ({ value, label: t(THEME_LABEL[value]) }))}
                    value={theme.pref}
                    onChange={(value) => {
                      setThemeOpen(false);
                      theme.setPref(value);
                    }}
                  />
                </View>
              ) : null}
            </View>
            {AUTH_ENABLED ? (
              <>
                <Row icon="key-outline" title={t('account.password')} body={t('account.passwordBody')} onPress={() => setChanging((v) => !v)} />
                {changing ? (
                  <View style={{ gap: space.sm, paddingHorizontal: space.xs }}>
                    <Secret value={previous} onChangeText={setPrevious} placeholder={t('account.current')} />
                    <Secret value={next} onChangeText={setNext} placeholder={t('account.next')} />
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                      <Ionicons name="information-circle-outline" size={16} color={ink(0.72)} style={{ marginTop: 1 }} />
                      <AppText style={{ flex: 1, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, color: ink(0.72) }}>{t('auth.passwordHint')}</AppText>
                    </View>
                    {error ? (
                      <AppText variant="small" style={{ color: colors.expense }}>
                        {error}
                      </AppText>
                    ) : null}
                    <Tap onPress={savePassword} disabled={!previous || !strong(next) || busy} accessibilityLabel={t('account.save')} scale={0.98}>
                      <View style={{ height: 48, borderRadius: 24, backgroundColor: fg(), alignItems: 'center', justifyContent: 'center', opacity: previous && strong(next) ? 1 : 0.55 }}>
                        <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 15, color: onFg() }}>{busy ? t('account.saving') : t('account.save')}</AppText>
                      </View>
                    </Tap>
                  </View>
                ) : null}
              </>
            ) : null}
            {AUTH_ENABLED ? (
              <View style={{ marginTop: space.sm, borderTopWidth: 0.5, borderTopColor: colors.hairline, paddingTop: space.sm, gap: space.sm }}>
                {confirmOut ? (
                  <View style={{ gap: space.sm, paddingHorizontal: space.xs }} accessibilityLiveRegion="polite">
                    <AppText variant="label">{t('account.signOutBody')}</AppText>
                    <AppText variant="small" tone="muted">
                      {t('account.signOutDetail')}
                    </AppText>
                    <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xs }}>
                      <Tap onPress={() => setConfirmOut(false)} accessibilityLabel={t('account.cancel')} style={{ flex: 1 }}>
                        <View style={{ height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', ...liquid() }}>
                          <AppText variant="label">{t('account.cancel')}</AppText>
                        </View>
                      </Tap>
                      <Tap onPress={signOut} accessibilityLabel={t('account.signOut')} style={{ flex: 1 }}>
                        <View style={{ height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.expense }}>
                          <AppText variant="label" style={{ color: '#FFFFFF' }}>
                            {t('account.signOut')}
                          </AppText>
                        </View>
                      </Tap>
                    </View>
                  </View>
                ) : (
                  <Row icon="log-out-outline" title={t('account.signOut')} onPress={() => setConfirmOut(true)} danger />
                )}
              </View>
            ) : (
              // Sin inicio de sesión (modo local): el botón se ve, apagado, y dice por qué.
              <View style={{ marginTop: space.sm, borderTopWidth: 0.5, borderTopColor: colors.hairline, paddingTop: space.sm, opacity: 0.5 }} accessibilityState={{ disabled: true }}>
                <Row icon="log-out-outline" title={t('account.signOut')} body={t('account.localMode')} onPress={() => {}} danger />
              </View>
            )}
          </View>
        </View>
        </View>
      </View>
    </Modal>
  );
}

function Row({ icon, title, body, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; title: string; body?: string; onPress: () => void; danger?: boolean }) {
  const { colors } = useAppTheme();
  const tint = danger ? colors.expense : fg();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={body ? `${title}. ${body}` : title}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingVertical: space.sm, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={tint} />
      <View style={{ flex: 1 }}>
        <AppText variant="label" style={{ color: tint }}>
          {title}
        </AppText>
        {body ? (
          <AppText variant="caption" tone="muted">
            {body}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

function Secret({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  const [hidden, setHidden] = useState(true);
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54, paddingHorizontal: space.lg, borderRadius: 18, ...fieldGlass() }}>
      <Ionicons name="lock-closed-outline" size={18} color={ink(0.85)} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={ink(0.6)}
        secureTextEntry={hidden}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        style={{ flex: 1, minWidth: 0, height: 54, color: fg(), fontFamily: fontFamily.regular, fontSize: 16, outlineStyle: 'none' as never }}
      />
      <Tap onPress={() => setHidden((h) => !h)} accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')} scale={0.9} style={{ padding: 6 }}>
        <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={ink(0.85)} />
      </Tap>
    </View>
  );
}
