import { fg, fieldGlass, ink, onFg } from '@/theme/ink';
import { Rise } from '@/kit/Reveal';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useI18n } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
import { Backdrop } from '@/kit/Ambient';
import { Tap } from '@/kit/Tap';
import { AuthError } from '@/lib/cognito';
import { useAuth } from '@/state/Auth';
import { useAppTheme } from '@/theme/ThemeProvider';
import { cta, fontFamily, layout, space } from '@/theme/tokens';
import { AiOrb } from '@/ui/Brand';
import { LanguageMenu } from '@/ui/LanguageMenu';
import { AppText, Em } from '@/ui/Text';

/**
 * Entrada a Orka, dentro de la app (sin abrir otra página):
 *   signIn      correo + contraseña
 *   signUp      crear cuenta → confirm (código por correo) → entra solo
 *   forgot      pide el código → reset (código + contraseña nueva) → entra solo
 *   newPassword primera entrada con la contraseña temporal que envió Cognito
 * Campos con autocompletar de iOS (correo, contraseña, código de un solo uso).
 */
type Mode = 'signIn' | 'signUp' | 'confirm' | 'forgot' | 'reset' | 'newPassword';

const COPY: Record<Mode, { title: [MessageKey, MessageKey]; body: MessageKey; cta: MessageKey }> = {
  signIn: { title: ['auth.signInTitleA', 'auth.signInTitleB'], body: 'auth.signInBody', cta: 'auth.signInCta' },
  signUp: { title: ['auth.signUpTitleA', 'auth.signUpTitleB'], body: 'auth.signUpBody', cta: 'auth.signUpCta' },
  confirm: { title: ['auth.confirmTitleA', 'auth.confirmTitleB'], body: 'auth.confirmBody', cta: 'auth.confirmCta' },
  forgot: { title: ['auth.forgotTitleA', 'auth.forgotTitleB'], body: 'auth.forgotBody', cta: 'auth.forgotCta' },
  reset: { title: ['auth.resetTitleA', 'auth.resetTitleB'], body: 'auth.resetBody', cta: 'auth.resetCta' },
  newPassword: { title: ['auth.newTitleA', 'auth.newTitleB'], body: 'auth.newBody', cta: 'auth.newCta' },
};

export function SignInScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const auth = useAuth();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [session, setSession] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const passwordRef = useRef<TextInput>(null);

  const go = (next: Mode) => {
    setMode(next);
    setError('');
    setNote('');
    setCode('');
    if (next !== 'confirm') setPassword('');
  };

  const needsEmail = mode !== 'newPassword';
  const needsPassword = mode !== 'forgot' && mode !== 'confirm';
  const needsCode = mode === 'confirm' || mode === 'reset';
  const creating = mode !== 'signIn';
  const ready =
    (!needsEmail || /\S+@\S+\.\S+/.test(email)) && (!needsPassword || password.length >= (creating ? 10 : 1)) && (!needsCode || code.trim().length >= 6);

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    setNote('');
    try {
      if (mode === 'signIn') {
        const r = await auth.signIn(email, password);
        if (r.kind === 'newPassword') {
          setSession(r.session);
          go('newPassword');
        } else if (r.kind === 'confirm') {
          await auth.resendCode(email);
          setMode('confirm');
          setNote(t('auth.unconfirmed'));
        }
      } else if (mode === 'signUp') {
        await auth.signUp(email, password);
        setMode('confirm');
      } else if (mode === 'confirm') {
        await auth.confirmSignUp(email, code, password);
      } else if (mode === 'forgot') {
        await auth.forgotPassword(email);
        go('reset');
          setNote(t('auth.codeSent', { email: email.trim() }));
      } else if (mode === 'reset') {
        await auth.confirmForgotPassword(email, code, password);
      } else {
        await auth.completeNewPassword(email, password, session);
      }
    } catch (e) {
      setError(e instanceof AuthError ? e.message : t('auth.fail'));
    } finally {
      setBusy(false);
    }
  };

  const copy = COPY[mode];
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.depthTop }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop />
      <View style={{ position: 'absolute', top: 16, right: 16, zIndex: 5 }}>
        <LanguageMenu />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.xl }}>
        <View style={{ width: '100%', maxWidth: layout.appMax, alignSelf: 'center', gap: space.lg, alignItems: 'center' }}>
          {/* El velero pegado al saludo: el lienzo de luces trae aire propio abajo. */}
          <View style={{ marginBottom: -16 }}>
            <Drift>
              <AiOrb size={168} />
            </Drift>
          </View>

          <View style={{ gap: 8, alignItems: 'center', alignSelf: 'stretch' }}>
            <Rise>
            <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.semibold, fontSize: 42, lineHeight: 46, letterSpacing: -1.9, textAlign: 'center' }}>
              {t(copy.title[0])}
              <Em glow="dusk">{t(copy.title[1])}</Em>
            </AppText>
            </Rise>
            <Rise line={1}>
            <AppText style={{ fontFamily: fontFamily.regular, fontSize: 18, lineHeight: 26, textAlign: 'center', color: ink(0.72) }}>
              {note || t(copy.body)}
            </AppText>
            </Rise>
          </View>

          {/* Formulario en un grupo de vidrio; cada campo es una fila como en Ajustes de iOS. */}
          <View style={{ gap: space.sm, alignSelf: 'stretch' }}>
            <View style={{ borderRadius: 18, ...fieldGlass(), overflow: 'hidden' }}>
              {needsEmail ? (
                <Field
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('auth.email')}
                  editable={mode === 'signIn' || mode === 'signUp' || mode === 'forgot'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="username"
                  returnKeyType={needsPassword || needsCode ? 'next' : 'go'}
                  onSubmitEditing={() => (needsPassword ? passwordRef.current?.focus() : submit())}
                />
              ) : null}
              {needsCode ? (
                <Field
                  icon="keypad-outline"
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                  placeholder={t('auth.code')}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  divider={needsEmail}
                />
              ) : null}
              {needsPassword ? (
                <Field
                  inputRef={passwordRef}
                  icon="lock-closed-outline"
                  value={password}
                  onChangeText={setPassword}
                  placeholder={creating ? t('auth.newPassword') : t('auth.password')}
                  secure
                  autoComplete={creating ? 'new-password' : 'current-password'}
                  textContentType={creating ? 'newPassword' : 'password'}
                  returnKeyType="go"
                  onSubmitEditing={submit}
                  divider={needsEmail || needsCode}
                />
              ) : null}
            </View>
            {creating && needsPassword ? <Hint text={t('auth.passwordHint')} /> : null}
          </View>

          {error ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', alignSelf: 'stretch' }} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={18} color={colors.expense} style={{ marginTop: 1 }} />
              <AppText variant="small" style={{ flex: 1, color: colors.expense }}>
                {error}
              </AppText>
            </View>
          ) : null}

          {/* El botón aparece cuando el formulario es válido; mientras, guarda su lugar para que nada salte. */}
          <Pressable
            onPress={submit}
            disabled={!ready || busy}
            pointerEvents={ready ? 'auto' : 'none'}
            accessibilityElementsHidden={!ready}
            importantForAccessibility={ready ? 'auto' : 'no-hide-descendants'}
            accessibilityRole="button"
            accessibilityLabel={t(copy.cta)}
            accessibilityState={{ disabled: !ready || busy }}
            {...(Platform.OS === 'web' && !ready ? ({ 'aria-hidden': true, tabIndex: -1 } as object) : null)}
            style={({ pressed }) => ({
              alignSelf: 'stretch',
              minHeight: cta.minHeight,
              paddingHorizontal: cta.paddingX,
              paddingVertical: cta.paddingY,
              borderRadius: cta.radius,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: fg(),
              opacity: !ready ? 0 : busy ? 0.7 : pressed ? 0.85 : 1,
              transform: [{ translateY: ready ? 0 : 6 }],
              ...(Platform.OS === 'web' ? ({ transitionProperty: 'opacity, transform', transitionDuration: '180ms', cursor: 'pointer' } as object) : null),
            })}>
            <AppText style={{ fontFamily: fontFamily.semibold, fontSize: cta.fontSize, lineHeight: 22, color: onFg() }}>
              {busy ? t('auth.wait') : t(copy.cta)}
            </AppText>
          </Pressable>

          {/* Caminos secundarios como enlaces de texto. */}
          <View style={{ alignItems: 'center', gap: 2 }}>
            {mode === 'signIn' ? (
              <>
                <TextLink label={t('auth.forgotLink')} onPress={() => go('forgot')} />
                <TextLink label={t('auth.createLink')} onPress={() => go('signUp')} />
              </>
            ) : null}
            {mode === 'confirm' ? (
              <TextLink
                label={t('auth.resend')}
                onPress={() => {
                  auth
                    .resendCode(email)
                    .then(() => setNote(t('auth.resendNote')))
                    .catch((e) => setError(e instanceof AuthError ? e.message : t('auth.resendFail')));
                }}
              />
            ) : null}
            {mode === 'reset' ? <TextLink label={t('auth.anotherCode')} onPress={() => go('forgot')} /> : null}
            {mode !== 'signIn' ? <TextLink label={t('auth.back')} onPress={() => go('signIn')} /> : null}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = TextInputProps & { icon: ComponentProps<typeof Ionicons>['name']; secure?: boolean; divider?: boolean; inputRef?: Ref<TextInput> };

function Field({ icon, secure, divider, inputRef, ...input }: FieldProps) {
  const [hidden, setHidden] = useState(true);
  const { t } = useI18n();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: 54,
        paddingHorizontal: space.lg,
        borderTopWidth: divider ? 0.5 : 0,
        borderTopColor: ink(0.25),
      }}>
      <Ionicons name={icon} size={18} color={ink(0.85)} />
      <TextInput
        ref={inputRef}
        placeholderTextColor={ink(0.6)}
        secureTextEntry={secure && hidden}
        autoCorrect={false}
        style={{ flex: 1, minWidth: 0, height: 54, color: fg(), fontFamily: fontFamily.regular, fontSize: 16, outlineStyle: 'none' as never }}
        {...input}
      />
      {secure ? (
        <Tap onPress={() => setHidden((h) => !h)} accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')} scale={0.9} style={{ padding: 6 }}>
          <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={ink(0.85)} />
        </Tap>
      ) : null}
    </View>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4 }}>
      <Ionicons name="information-circle-outline" size={16} color={ink(0.72)} style={{ marginTop: 1 }} />
      <AppText style={{ flex: 1, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, color: ink(0.72) }}>{text}</AppText>
    </View>
  );
}

function Drift({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    y.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * 16 - 8 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} scale={0.97} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.md }}>
      <AppText style={{ fontFamily: fontFamily.medium, fontSize: 15, color: fg() }}>{label}</AppText>
    </Tap>
  );
}
