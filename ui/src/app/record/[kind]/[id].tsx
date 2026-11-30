import { Ionicons } from '@expo/vector-icons';
import { fg, fieldGlass, ink, isLightTheme, onFg } from '@/theme/ink';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, TextInput, View } from 'react-native';

import { api, ApiError, type RecordKind } from '@/api/client';
import { useAccounts, usePeriod } from '@/api/hooks';
import { invalidateAll } from '@/api/useQuery';
import type { Account, Loan, Movement, Property } from '@/api/types';
import { useI18n } from '@/i18n';
import { Tap } from '@/kit/Tap';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const TITLES: Record<RecordKind, 'record.expense' | 'record.income' | 'record.loan' | 'record.accountNew' | 'record.propertyNew'> = {
  expenses: 'record.expense',
  income: 'record.income',
  loans: 'record.loan',
  accounts: 'record.accountNew',
  properties: 'record.propertyNew',
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function num(value: string) {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

export default function RecordScreen() {
  const { kind, id } = useLocalSearchParams<{ kind: RecordKind; id: string }>();
  const { t } = useI18n();
  const creating = id === 'new';
  const title = t(TITLES[kind] ?? 'record.add');
  return (
    <Screen back title={creating ? `${t('record.add')} ${title.toLowerCase()}` : title}>
      <Form kind={kind} id={id} creating={creating} />
    </Screen>
  );
}

function Form({ kind, id, creating }: { kind: RecordKind; id: string; creating: boolean }) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const { month } = useMonth();
  const period = usePeriod(month);
  const accounts = useAccounts().data ?? [];
  const [values, setValues] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(creating);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const accountKey = accounts.map((a) => a.id).join(',');

  useEffect(() => {
    if (creating) {
      setValues((current) => ({
        moneda: 'CRC',
        pago: today(),
        tipo: 'debito',
        uso: 'vivienda',
        prioridad: 'need',
        repite: 'no',
        saldoFecha: today(),
        ...current,
        idCuenta: current.idCuenta || accounts[0]?.id || '',
      }));
      return;
    }
    if (!period.data) return;
    setValues(seedOf(kind, id, period.data.expenses, period.data.income, period.data.loans, period.data.recurringExpenses ?? [], period.data.propiedades, accounts) as unknown as Record<string, string>);
    setReady(true);
  }, [creating, period.data, kind, id, accountKey]);

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const body = bodyOf(kind, values, creating);
      if (creating) await api.createRecord(kind, body);
      else await api.updateRecord(kind, id, body);
      invalidateAll();
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('account.saveFail'));
      setBusy(false);
    }
  };

  const remove = () => {
    const run = async () => {
      setBusy(true);
      try {
        await api.deleteRecord(kind, id);
        invalidateAll();
        router.back();
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t('account.saveFail'));
        setBusy(false);
      }
    };
    if (Platform.OS === 'web') {
      if (window.confirm(t('record.confirmDelete'))) void run();
      return;
    }
    Alert.alert(t('record.delete'), t('record.confirmDelete'), [
      { text: t('account.cancel'), style: 'cancel' },
      { text: t('record.delete'), style: 'destructive', onPress: () => void run() },
    ]);
  };

  if (!ready) return null;
  const movement = kind === 'expenses' || kind === 'income' || kind === 'loans';

  return (
    <View style={{ gap: space.md }}>
      {movement || kind === 'properties' || kind === 'accounts' ? (
        <Field label={t('record.title')} value={values.titulo ?? ''} onChange={(v) => set('titulo', v)} />
      ) : null}
      {movement ? (
        <>
          <Field label={t('record.amount')} value={values.monto ?? ''} onChange={(v) => set('monto', v)} keyboard="decimal-pad" />
          <Chips label={t('record.currency')} value={values.moneda || 'CRC'} options={['CRC', 'USD']} onChange={(v) => set('moneda', v)} />
          <Chips label={t('record.account')} value={values.idCuenta ?? ''} options={accounts.map((a) => a.id || '')} labels={accounts.map((a) => a.nombre)} onChange={(v) => set('idCuenta', v)} />
          {!accounts.length ? <AppText variant="small" tone="muted">{t('record.needAccount')}</AppText> : null}
          <Field label={t('record.date')} value={values.pago ?? today()} onChange={(v) => set('pago', v)} date />
        </>
      ) : null}
      {kind === 'accounts' ? (
        <>
          <Chips label={t('record.account')} value={values.tipo || 'debito'} options={['efectivo', 'debito', 'credito']} onChange={(v) => set('tipo', v)} />
          <Chips label={t('record.currency')} value={values.moneda || 'CRC'} options={['CRC', 'USD']} onChange={(v) => set('moneda', v)} />
          <Field label={t('record.balance')} value={values.saldo ?? ''} onChange={(v) => set('saldo', v)} keyboard="decimal-pad" />
          <Field label={t('record.balanceDate')} value={values.saldoFecha ?? today()} onChange={(v) => set('saldoFecha', v)} date />
        </>
      ) : null}
      {kind === 'properties' ? <Chips label={t('record.use')} value={values.uso || 'vivienda'} options={['alquiler', 'vivienda']} onChange={(v) => set('uso', v)} /> : null}

      {movement ? (
        <Tap onPress={() => setMore((v) => !v)} accessibilityLabel={t('record.more')}>
          <AppText variant="label">{t('record.more')}</AppText>
        </Tap>
      ) : null}
      {more && movement ? (
        <View style={{ gap: space.md }}>
          <Field label={t('record.category')} value={values.categoria ?? ''} onChange={(v) => set('categoria', v)} />
          {kind === 'expenses' ? (
            <Chips label={t('record.priority')} value={values.prioridad || 'need'} options={['must', 'need', 'want']} onChange={(v) => set('prioridad', v)} />
          ) : null}
          <Field label={t('record.group')} value={values.grupo ?? ''} onChange={(v) => set('grupo', v)} />
          <Field label={t('record.property')} value={values.propiedad ?? ''} onChange={(v) => set('propiedad', v)} />
          <Chips label={t('record.repeat')} value={values.repite || 'no'} options={['no', 'mensual', 'quincenal', 'semanal', 'anual']} onChange={(v) => set('repite', v)} />
          {kind === 'loans' ? (
            <>
              <Chips label={t('record.loanType')} value={values.tipo || 'personal'} options={['hipoteca', 'tasa_cero', 'extrafinanciamiento', 'personal', 'vehiculo']} onChange={(v) => set('tipo', v)} />
              <Field label={t('record.rate')} value={values.tasa ?? ''} onChange={(v) => set('tasa', v)} keyboard="decimal-pad" />
              <Field label={t('record.installments')} value={values.cuotas ?? ''} onChange={(v) => set('cuotas', v)} keyboard="number-pad" />
              <Field label={t('record.start')} value={values.desde ?? ''} onChange={(v) => set('desde', v)} date />
              <Field label={t('record.original')} value={values.original ?? ''} onChange={(v) => set('original', v)} keyboard="decimal-pad" />
              <Field label={t('record.lender')} value={values.acreedor ?? ''} onChange={(v) => set('acreedor', v)} />
              <Field label={t('record.cancelled')} value={values.cancelado ?? ''} onChange={(v) => set('cancelado', v)} date />
            </>
          ) : null}
        </View>
      ) : null}

      {error ? <AppText variant="small" style={{ color: colors.expense }}>{error}</AppText> : null}
      <Tap onPress={save} disabled={busy} accessibilityLabel={t('record.save')} scale={0.98}>
        <View style={{ height: 48, borderRadius: 24, backgroundColor: fg(), alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}>
          <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 15, color: onFg() }}>{busy ? t('record.saving') : t('record.save')}</AppText>
        </View>
      </Tap>
      {!creating ? (
        <Tap onPress={remove} disabled={busy} accessibilityLabel={t('record.delete')}>
          <AppText variant="label" style={{ color: colors.expense, textAlign: 'center' }}>{t('record.delete')}</AppText>
        </Tap>
      ) : null}
    </View>
  );
}

function loanKind(loan?: Loan) {
  const label = (loan?.label || '').toLowerCase();
  if (label.includes('hipoteca') || loan?.categoria === 'Realty') return 'hipoteca';
  if (label.includes('tasa 0')) return 'tasa_cero';
  if (label.includes('extra')) return 'extrafinanciamiento';
  if (label.includes('veh')) return 'vehiculo';
  return 'personal';
}

function seedOf(kind: RecordKind, id: string, expenses: Movement[], income: Movement[], loans: Loan[], recurring: Movement[], properties: Property[], accounts: Account[]) {
  if (kind === 'accounts') {
    const account = accounts.find((a) => a.id === id);
    return {
      titulo: account?.nombre ?? '',
      tipo: account?.tipo ?? 'debito',
      moneda: account?.monedas?.[0] ?? 'CRC',
      saldo: account?.saldo_actual?.CRC != null ? String(account.saldo_actual.CRC) : '',
      saldoFecha: account?.saldo_actual?.fecha?.slice(0, 10) ?? today(),
    };
  }
  if (kind === 'properties') {
    const property = properties.find((p) => p.id === id);
    return { titulo: property?.nombre ?? '', uso: property?.uso ?? 'vivienda' };
  }
  const list = kind === 'income' ? income : kind === 'loans' ? loans : [...expenses, ...recurring];
  const row = list.find((item) => item.id === id);
  const loan = row as Loan | undefined;
  return {
    titulo: row?.nota || row?.label || '',
    monto: row ? String(row.monto) : '',
    moneda: row?.tipo_moneda ?? 'CRC',
    idCuenta: row?.idCuenta ?? accounts[0]?.id ?? '',
    pago: row?.fecha_pago?.slice(0, 10) ?? today(),
    categoria: row?.categoria ?? '',
    prioridad: row?.prioridad ?? 'need',
    grupo: row?.label ?? '',
    propiedad: row?.propiedad ?? '',
    repite: row?.es_recurrente ? row.frecuencia_recurrencia || 'mensual' : 'no',
    tipo: loanKind(loan),
    tasa: loan?.porcentaje_interes_anual != null ? String(loan.porcentaje_interes_anual) : '',
    cuotas: loan?.cuotas_totales != null ? String(loan.cuotas_totales) : '',
    desde: loan?.fecha_inicio?.slice(0, 10) ?? '',
    original: loan?.monto_credito != null ? String(loan.monto_credito) : '',
    acreedor: loan?.origen ?? '',
    cancelado: loan?.fecha_cancelacion?.slice(0, 10) ?? '',
  };
}

function bodyOf(kind: RecordKind, values: Record<string, string>, creating: boolean) {
  if (kind === 'accounts') {
    const amount = num(values.saldo ?? '');
    return {
      nombre: values.titulo,
      tipo: values.tipo || 'debito',
      ...(creating ? { monedas: [values.moneda || 'CRC'] } : {}),
      saldo: amount == null ? undefined : { CRC: values.moneda === 'USD' ? undefined : amount, USD: values.moneda === 'USD' ? amount : undefined, fecha: values.saldoFecha || today() },
    };
  }
  if (kind === 'properties') return { nombre: values.titulo, uso: values.uso || 'vivienda' };
  const body: Record<string, unknown> = {
    titulo: values.titulo,
    monto: num(values.monto ?? '') ?? 0,
    moneda: values.moneda || 'CRC',
    idCuenta: values.idCuenta,
    pago: values.pago || today(),
    categoria: values.categoria || undefined,
    grupo: values.grupo || undefined,
    propiedad: values.propiedad || null,
    prioridad: kind === 'expenses' ? values.prioridad || 'need' : undefined,
    recurrencia: !values.repite || values.repite === 'no' ? null : { frecuencia: values.repite },
  };
  if (kind === 'loans') {
    delete body.recurrencia;
    body.tipo = values.tipo || 'personal';
    body.tasaAnual = num(values.tasa ?? '');
    body.cuotas = num(values.cuotas ?? '');
    body.desde = values.desde || undefined;
    body.montoOriginal = num(values.original ?? '');
    body.acreedor = values.acreedor || undefined;
    body.canceladoEl = values.cancelado || null;
  }
  return body;
}

function isoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '';
}

function Field({ label, value, onChange, keyboard, date }: { label: string; value: string; onChange: (v: string) => void; keyboard?: 'decimal-pad' | 'number-pad'; date?: boolean }) {
  const webDate = date && Platform.OS === 'web';
  const icon = keyboard ? 'cash-outline' : 'create-outline';
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="caption" tone="muted">{label}</AppText>
      {/* Como los campos de entrar: vidrio, ícono a la izquierda y el texto en la misma fila. */}
      <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54, paddingHorizontal: webDate ? 0 : space.lg, borderRadius: 18, ...fieldGlass() }}>
        {webDate ? null : <Ionicons name={icon} size={18} color={ink(0.85)} />}
        {webDate ? (
          <>
            <input
              className="orka-date"
              type="date"
              value={isoDate(value)}
              aria-label={label}
              onChange={(event) => onChange(event.currentTarget.value)}
              onClick={(event) => {
                const input = event.currentTarget;
                // En Chrome el indicador cubre todo el campo y ya abre el calendario.
                const indicator = getComputedStyle(input, '::-webkit-calendar-picker-indicator');
                if (indicator.position === 'absolute') return;
                if (typeof input.showPicker === 'function') {
                  try {
                    input.showPicker();
                  } catch {
                    /* Este gesto no deja abrir el calendario. */
                  }
                }
              }}
              style={{
                width: '100%',
                height: 54,
                margin: 0,
                paddingLeft: 16,
                paddingRight: 44,
                border: 'none',
                background: 'transparent',
                color: fg(),
                fontFamily: fontFamily.regular,
                fontSize: 16,
                outline: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                boxSizing: 'border-box',
                colorScheme: isLightTheme() ? 'light' : 'dark',
              }}
            />
            <View pointerEvents="none" style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
              <Ionicons name="calendar-outline" size={18} color={ink(0.85)} />
            </View>
          </>
        ) : (
          <TextInput
            value={value}
            onChangeText={onChange}
            keyboardType={keyboard}
            accessibilityLabel={label}
            placeholderTextColor={ink(0.6)}
            style={{ flex: 1, minWidth: 0, height: 54, color: fg(), fontFamily: fontFamily.regular, fontSize: 16, outlineStyle: 'none' as never }}
          />
        )}
      </View>
    </View>
  );
}

function Chips({ label, value, options, labels, onChange }: { label: string; value: string; options: string[]; labels?: string[]; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="caption" tone="muted">{label}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.filter(Boolean).map((option, i) => {
          const active = option === value;
          return (
            <Tap key={option} onPress={() => onChange(option)} accessibilityLabel={labels?.[i] || option} accessibilityState={{ selected: active }}>
              <View style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? fg() : ink(0.12) }}>
                <AppText style={{ fontFamily: fontFamily.medium, fontSize: 14, color: active ? onFg() : fg() }}>{labels?.[i] || option}</AppText>
              </View>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
