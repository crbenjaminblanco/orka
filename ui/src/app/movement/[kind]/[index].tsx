import { translate , useI18n } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
import { Ionicons } from '@expo/vector-icons';
import { router , useLocalSearchParams } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Alert, Platform, View } from 'react-native';

import { api, ApiError, type RecordKind } from '@/api/client';
import { usePeriod } from '@/api/hooks';
import { invalidateAll } from '@/api/useQuery';
import type { MovementKind, PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { ActionPill, CtaButton } from '@/kit/Buttons';
import { Celebration, type CelebrationInfo } from '@/kit/Celebration';
import { Ring, StackBar } from '@/kit/Charts';
import { Reveal } from '@/kit/Reveal';
import { Tap } from '@/kit/Tap';
import { Avatar } from '@/kit/Rows';
import { PayOffSheet } from '@/kit/PayOffSheet';
import { Glass, Panel } from '@/kit/Surfaces';
import { bankColor, bankInitials, bankLabel, bankOf } from '@/lib/accounts';
import { categoryMeta, PRIORITY } from '@/lib/categories';
import { daysUntil, longDate, monthYear, parseDay, shortDate } from '@/lib/dates';
import { chargeDay, debtAvalanche, isSettled, movementTitle, rowsOf, sum, type LoanRow, type Row } from '@/lib/finance';
import { formatPercent, toCrc } from '@/lib/format';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { Divider } from '@/ui/Data';
import { Screen } from '@/ui/Screen';
import { Empty, ErrorState, Loading } from '@/ui/StateView';
import { AppText } from '@/ui/Text';

const KIND_LABEL: Record<MovementKind, MessageKey> = { expense: 'mv.expense', income: 'mv.income', loan: 'mv.loan' };
const FREQ: Record<string, { label: MessageKey; perYear: number; months: number }> = {
  mensual: { label: 'mv.everyMonth', perYear: 12, months: 1 },
  quincenal: { label: 'mv.everyFortnight', perYear: 24, months: 0.5 },
  semanal: { label: 'mv.everyWeek', perYear: 52, months: 0.25 },
  anual: { label: 'mv.everyYear', perYear: 1, months: 12 },
};

export default function MovementDetail() {
  const params = useLocalSearchParams<{ kind: MovementKind; index: string; id?: string; y?: string; m?: string }>();
  const now = new Date();
  const month = { year: Number(params.y) || now.getFullYear(), month: Number(params.m) || now.getMonth() + 1 };
  const { data, error, loading, refetch } = usePeriod(month);
  const title = translate(KIND_LABEL[params.kind] ?? 'mv.detail');

  if (loading) return <Screen back title={title}><Loading /></Screen>;
  if (!data) return <Screen back title={title}><ErrorState error={error} onRetry={refetch} /></Screen>;
  const rows = rowsOf(data);
  const list: Row[] = params.kind === 'income' ? rows.income : params.kind === 'loan' ? rows.loans : rows.expenses;
  // La posición cambia si se borra o agrega algo; con el id se abre siempre el mismo registro.
  const byIndex = list[Number(params.index)];
  const row = !params.id || byIndex?.id === params.id ? byIndex : list.find((r) => r.id === params.id);
  if (!row) {
    return (
      <Screen back title={title}>
        <Empty icon="search-outline" title={translate('mv.notFoundTitle')} body={translate('mv.notFoundBody')} />
      </Screen>
    );
  }
  return (
    <Screen back title={title}>
      <Detail row={row} data={data} />
    </Screen>
  );
}

function Detail({ row, data }: { row: Row; data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const meta = categoryMeta(row.categoria);
  const income = row.kind === 'income';
  const settled = isSettled(row);
  const days = daysUntil(row.fecha_pago) ?? 0;
  const bank = bankOf(row.cuenta);
  const status = settled
    ? { text: days > 0 ? translate(income ? 'status.received' : 'status.paid') : translate(income ? 'mv.receivedOn' : 'mv.paidOn', { date: shortDate(row.fecha_pago) }), color: colors.income, bg: colors.incomeSoft, icon: 'checkmark-circle' as const }
    : days === 0
      ? { text: translate('mv.dueToday'), color: colors.warning, bg: colors.warningSoft, icon: 'alert-circle' as const }
      : days < 0
        ? { text: translate(income ? 'mv.lateIn' : 'mv.overdue', { date: shortDate(row.fecha_pago) }), color: colors.warning, bg: colors.warningSoft, icon: 'alert-circle' as const }
      : { text: translate(income ? 'mv.arrivesIn' : 'mv.dueIn', { days: days === 1 ? translate('mv.dayOne') : translate('mv.dayMany', { count: days }), date: shortDate(row.fecha_pago) }), color: colors.text, bg: colors.surfaceAlt, icon: 'time-outline' as const };

  return (
    <>
      <Reveal index={0}>
        <Glass tone="paper">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar icon={meta.icon} size={52} />
            <View style={{ flex: 1 }}>
              <AppText variant="heading" numberOfLines={2}>
                {movementTitle(row)}
              </AppText>
              <AppText variant="small" tone="muted" numberOfLines={1}>
                {meta.label}
                {row.label && row.label !== movementTitle(row) ? ` · ${row.label}` : ''}
              </AppText>
            </View>
          </View>
          <Amount amount={income ? row.monto : -row.monto} currency={row.tipo_moneda} size="display" color={income ? colors.income : colors.text} />
          {row.tipo_moneda === 'USD' ? (
            <AppText variant="small" tone="muted">
              ≈ {fmt.money(row.crc)} al tipo de cambio de venta
            </AppText>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Pill bg={status.bg}>
              <Ionicons name={status.icon} size={14} color={status.color} />
              <AppText variant="caption" style={{ color: status.color, fontFamily: fontFamily.bold }}>
                {status.text}
              </AppText>
            </Pill>
            <Pill bg={colors.surfaceAlt}>
              <Avatar initials={bankInitials(bank)} color={bankColor(bank)} size={18} />
              <AppText variant="caption" style={{ fontFamily: fontFamily.semibold }}>
                {bankLabel(bank)}
              </AppText>
            </Pill>
          </View>
        </Glass>
      </Reveal>
      {row.id ? <Actions row={row} settled={settled} data={data} /> : null}

      {row.kind === 'loan' ? <LoanSections loan={row as LoanRow} data={data} /> : <FlowSections row={row} data={data} />}

      {row.nota && row.nota !== movementTitle(row) ? (
        <Reveal index={5}>
          <Panel style={{ gap: 4 }}>
            <AppText variant="caption" tone="muted">
              {translate('mv.note')}
            </AppText>
            <AppText variant="body">{row.nota}</AppText>
          </Panel>
        </Reveal>
      ) : null}
    </>
  );
}

/** Cómo queda el mes con este pago hecho: lo que falta y cuánto se avanzó. Es lo que motiva a seguir. */
function celebrationOf(row: Row, data: PeriodResponse, compact: (n: number) => string): CelebrationInfo {
  const rows = rowsOf(data);
  const same = (r: Row) => r.kind === row.kind && r.index === row.index;
  const done = (r: Row) => same(r) || isSettled(r);
  if (row.kind === 'income') {
    const total = sum(rows.income);
    const got = sum(rows.income.filter(done));
    const pct = total > 0 ? got / total : 1;
    return {
      title: translate('party.received'),
      line: translate('party.incomeLine', { amount: compact(got) }),
      progress: pct,
      progressLabel: translate('party.incomeProgress', { pct: formatPercent(pct * 100) }),
      complete: pct >= 1,
    };
  }
  const out = [...rows.expenses, ...rows.loans];
  const total = sum(out);
  const left = out.filter((r) => !done(r));
  const pct = total > 0 ? (total - sum(left)) / total : 1;
  const loan = row as LoanRow;
  const line = !left.length
    ? translate('party.allDone')
    : translate(left.length === 1 ? 'party.leftOne' : 'party.leftMany', { count: left.length, amount: compact(sum(left)) });
  return {
    title: translate(row.kind === 'loan' ? 'party.installment' : 'party.paid'),
    line: row.kind === 'loan' && loan.cuotas_totales && loan.cuota_numero
      ? `${translate('party.loanStep', { n: loan.cuota_numero, total: loan.cuotas_totales })} ${line}`
      : line,
    progress: pct,
    progressLabel: translate('party.progress', { pct: formatPercent(pct * 100) }),
    complete: !left.length,
  };
}

const RECORD_KIND: Record<MovementKind, RecordKind> = { expense: 'expenses', income: 'income', loan: 'loans' };

/** Editar, marcar como pagado (o volver a pendiente) y eliminar, con confirmación antes de borrar. */
function Actions({ row, settled, data }: { row: Row; settled: boolean; data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fmt = useFmt();
  const [party, setParty] = useState(0);
  const [info, setInfo] = useState<CelebrationInfo | null>(null);
  const endParty = useCallback(() => setParty(0), []);
  const kind = RECORD_KIND[row.kind];
  const id = row.id ?? '';
  const income = row.kind === 'income';

  const run = async (work: () => Promise<unknown>, leave = false) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await work();
      invalidateAll();
      // Sin historial (se abrió con el enlace directo) no hay a dónde volver: va al inicio.
      if (leave) {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      }
      else setBusy(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('record.saveFail'));
      setBusy(false);
    }
  };

  // Al pagar (no al volver a pendiente) hay fiesta.
  const togglePaid = () =>
    void run(async () => {
      await api.setPaid(kind, id, chargeDay(row), !settled);
      if (!settled) {
        setInfo(celebrationOf(row, data, fmt.compact));
        setParty(Date.now());
      }
    });

  const remove = () => {
    const note = row.kind === 'loan' ? t('record.deleteLoan') : row.es_recurrente ? t('record.deleteRecurring') : '';
    const message = note ? `${t('record.confirmDelete')} ${note}` : t('record.confirmDelete');
    const go = () => void run(() => api.deleteRecord(kind, id), true);
    if (Platform.OS === 'web') {
      if (window.confirm(message)) go();
      return;
    }
    Alert.alert(t('record.delete'), message, [
      { text: t('account.cancel'), style: 'cancel' },
      { text: t('record.delete'), style: 'destructive', onPress: go },
    ]);
  };

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <ActionPill label={t('record.edit')} icon="create-outline" disabled={busy} onPress={() => router.push(`/record/${kind}/${id}`)} />
        <ActionPill
          label={settled ? t('record.markPending') : t(income ? 'record.markReceived' : 'record.markPaid')}
          icon={settled ? 'arrow-undo-outline' : 'checkmark-circle-outline'}
          dark={!settled}
          disabled={busy}
          onPress={togglePaid}
        />
        <ActionPill label={t('record.delete')} icon="trash-outline" danger disabled={busy} onPress={remove} />
      </View>
      {error ? (
        <AppText variant="small" style={{ color: colors.expense }}>
          {error}
        </AppText>
      ) : null}
      <Celebration burst={party} info={info} onDone={endParty} />
    </View>
  );
}

function Pill({ bg, children }: { bg: string; children: ReactNode }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, height: 30 }}>{children}</View>;
}

function Facts({ items }: { items: { label: string; value: string; strong?: boolean }[] }) {
  return (
    <Panel style={{ gap: 0 }}>
      {items.map((f, i) => (
        <View key={f.label}>
          {i > 0 && <Divider />}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: 11 }}>
            <AppText variant="small" tone="muted">
              {f.label}
            </AppText>
            <AppText variant={f.strong ? 'label' : 'small'} tabular style={{ textAlign: 'right', flexShrink: 1 }}>
              {f.value}
            </AppText>
          </View>
        </View>
      ))}
    </Panel>
  );
}

/** Próximos cobros de algo que se repite (los siguientes tres). */
function nextDates(row: Row, count = 3) {
  const freq = FREQ[row.frecuencia_recurrencia ?? ''];
  const start = parseDay(row.fecha_pago);
  if (!row.es_recurrente || !freq || !start || freq.months < 1) return [];
  const out: Date[] = [];
  for (let i = 1; i <= count; i += 1) out.push(new Date(start.getFullYear(), start.getMonth() + freq.months * i, start.getDate()));
  return out;
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function FlowSections({ row, data }: { row: Row; data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const rows = rowsOf(data);
  const income = row.kind === 'income';
  const base = income ? sum(rows.income) : sum([...rows.expenses, ...rows.loans]);
  const share = base > 0 ? (row.crc / base) * 100 : 0;
  const freq = FREQ[row.frecuencia_recurrencia ?? ''];
  const yearly = row.es_recurrente && freq ? row.crc * freq.perYear : null;
  const sameCategory = income ? [] : rows.expenses.filter((r) => r.categoria === row.categoria);
  const upcoming = nextDates(row);

  return (
    <>
      <Reveal index={1}>
        <Panel>
          <AppText variant="label">{translate(income ? 'mv.weighsIn' : 'mv.weighsOut')}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Ring value={share / 100} size={76} center={formatPercent(share, share < 10 ? 1 : 0)} sub={translate(income ? 'mv.ofIn' : 'mv.ofOut')} color={income ? colors.income : colors.text} />
            <View style={{ flex: 1, gap: 6 }}>
              {yearly ? (
                <View>
                  <AppText variant="caption" tone="muted">
                    {translate('mv.perYear')}
                  </AppText>
                  <AppText variant="label" tabular style={{ color: income ? colors.income : colors.warning }}>
                    {fmt.compact(yearly)}
                  </AppText>
                </View>
              ) : null}
              {sameCategory.length > 1 ? (
                <View>
                  <AppText variant="caption" tone="muted">
                    {translate('mv.allCategory', { category: categoryMeta(row.categoria).label.toLowerCase() })}
                  </AppText>
                  <AppText variant="label" tabular>
                    {fmt.compact(sum(sameCategory))} en {sameCategory.length} pagos
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>
          {row.prioridad ? (
            <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.control, padding: space.md, gap: 2 }}>
              <AppText variant="small" style={{ fontFamily: fontFamily.bold }}>
                {PRIORITY[row.prioridad].label}
              </AppText>
              <AppText variant="small" tone="muted">
                {row.prioridad === 'want'
                  ? yearly ? translate('mv.wantTipYearly', { amount: fmt.compact(yearly) }) : translate('mv.wantTip')
                  : row.prioridad === 'need'
                    ? translate('mv.needTip')
                    : translate('mv.mustTip')}
              </AppText>
            </View>
          ) : null}
        </Panel>
      </Reveal>

      {upcoming.length > 0 && (
        <Reveal index={2}>
          <Panel>
            <AppText variant="label">{translate(income ? 'mv.nextIncome' : 'mv.nextCharges')}</AppText>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {upcoming.map((d) => (
                <View key={d.toISOString()} style={{ flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: radius.control, padding: space.md, alignItems: 'center', gap: 2 }}>
                  <AppText variant="heading">{d.getDate()}</AppText>
                  <AppText variant="caption" tone="muted">
                    {MONTHS[d.getMonth()]} {d.getFullYear()}
                  </AppText>
                </View>
              ))}
            </View>
          </Panel>
        </Reveal>
      )}

      <Reveal index={3}>
        <Facts
          items={[
            { label: translate('breakdown.category'), value: categoryMeta(row.categoria).label },
            { label: translate('breakdown.account'), value: row.cuenta },
            { label: translate('mv.payDate'), value: longDate(row.fecha_pago) },
            ...(row.fecha_limite && row.fecha_limite !== row.fecha_pago ? [{ label: translate('mv.deadline'), value: longDate(row.fecha_limite) }] : []),
            { label: translate('mv.repeats'), value: row.es_recurrente ? (freq ? translate(freq.label) : translate('mv.yes')) : translate('mv.oneOff') },
          ]}
        />
      </Reveal>
    </>
  );
}

/** Meses para terminar con una cuota dada (amortización francesa). */
function monthsToPay(balance: number, payment: number, monthlyRate: number) {
  if (balance <= 0) return 0;
  if (monthlyRate <= 0) return Math.ceil(balance / payment);
  if (payment <= balance * monthlyRate) return Infinity;
  return Math.ceil(-Math.log(1 - (monthlyRate * balance) / payment) / Math.log(1 + monthlyRate));
}

/** Hoy en la zona horaria del teléfono, `YYYY-MM-DD`. */
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function confirmThen(title: string, message: string, action: string, go: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) go();
    return;
  }
  Alert.alert(title, message, [
    { text: translate('account.cancel'), style: 'cancel' },
    { text: action, onPress: go },
  ]);
}

function LoanSections({ loan, data }: { loan: LoanRow; data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const [paying, setPaying] = useState(false);
  const [party, setParty] = useState(0);
  const [info, setInfo] = useState<CelebrationInfo | null>(null);
  const [undoError, setUndoError] = useState('');
  const rate = data.fx?.venta;
  const done = loan.cuota_numero ?? 0;
  const total = loan.cuotas_totales ?? 0;
  const left = Math.max(0, total - done);
  const balance = toCrc(loan.saldo_pendiente ?? 0, loan.tipo_moneda, rate);
  const credit = toCrc(loan.monto_credito ?? 0, loan.tipo_moneda, rate);
  const interest = toCrc(loan.interes_cuota ?? 0, loan.tipo_moneda, rate);
  const capital = Math.max(0, loan.crc - interest);
  const annual = loan.porcentaje_interes_anual ?? 0;
  const r = annual / 1200;
  const remainingPaid = loan.crc * left;
  const futureInterest = Math.max(0, remainingPaid - balance);
  // Abonar un 20% extra cada mes: cuánto antes terminas y cuánto interés te ahorras.
  const extra = loan.crc * 0.2;
  const fasterMonths = monthsToPay(balance, loan.crc + extra, r);
  const savedMonths = Number.isFinite(fasterMonths) ? Math.max(0, left - fasterMonths) : 0;
  const savedInterest = Number.isFinite(fasterMonths) ? Math.max(0, futureInterest - Math.max(0, (loan.crc + extra) * fasterMonths - balance)) : 0;
  const top = debtAvalanche(rowsOf(data).loans as LoanRow[], rate)[0];
  const isTop = top?.loan.index === loan.index;
  const canPayOff = !!loan.id && !loan.cancelado && balance > 0;

  // Saldar: se guarda la fecha de cancelación de hoy. Primero la fiesta; al terminar se recargan los datos
  // y se vuelve a la lista (este mes ya no trae la cuota, así que el detalle dejaría de existir).
  const payOff = async () => {
    await api.updateRecord('loans', loan.id ?? '', { canceladoEl: todayKey() });
    setPaying(false);
    setInfo({
      title: translate('payoff.done'),
      line: futureInterest > 0
        ? translate('payoff.doneLineSaved', { monthly: fmt.compact(loan.crc), saved: fmt.compact(futureInterest) })
        : translate('payoff.doneLine', { monthly: fmt.compact(loan.crc) }),
      progress: 1,
      progressLabel: translate('payoff.doneProgress'),
      complete: true,
    });
    setParty(Date.now());
  };
  const afterParty = useCallback(() => {
    setParty(0);
    invalidateAll();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  const undo = () =>
    confirmThen(translate('payoff.undo'), translate('payoff.undoConfirm'), translate('payoff.undo'), () => {
      setUndoError('');
      api
        .updateRecord('loans', loan.id ?? '', { canceladoEl: null })
        .then(() => invalidateAll())
        .catch((e: unknown) => setUndoError(e instanceof ApiError ? e.message : translate('record.saveFail')));
    });

  return (
    <>
      <Reveal index={1}>
        <Panel>
          <AppText variant="label">{translate('mv.progress')}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Ring value={total ? done / total : 0} size={92} center={`${done}/${total}`} sub={translate('mv.payments')} />
            <View style={{ flex: 1, gap: 8 }}>
              <View>
                <AppText variant="caption" tone="muted">
                  {translate('mv.youOwe')}
                </AppText>
                <Amount amount={balance} size="md" color={colors.debt} />
              </View>
              <AppText variant="small" tone="muted">
                {loan.cancelado ? translate('mv.paidOff') : translate(left === 1 ? 'mv.leftOne' : 'mv.leftMany', { count: left, end: loan.fecha_fin ? translate('mv.endsIn', { date: monthYear(loan.fecha_fin) ?? '' }) : '' })}
              </AppText>
            </View>
          </View>
          {credit > 0 ? (
            <View style={{ gap: 6 }}>
              <StackBar parts={[{ key: 'paid', value: Math.max(0, credit - balance), color: colors.text }, { key: 'left', value: balance, color: colors.border }]} height={8} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText variant="caption" tone="muted">
                  {translate('mv.alreadyPaid', { amount: fmt.compact(Math.max(0, credit - balance)) })}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {translate('mv.credit', { amount: fmt.compact(credit) })}
                </AppText>
              </View>
            </View>
          ) : null}
          {canPayOff ? (
            // Aparte de "Marcar como pagado": ese es de cada mes, este se usa una vez.
            <CtaButton label={translate('payoff.title')} onPress={() => setPaying(true)} tone="glass" />
          ) : null}
          {loan.cancelado && loan.id && loan.fecha_cancelacion ? (
            <Tap onPress={undo} accessibilityLabel={translate('payoff.undo')} style={{ alignSelf: 'flex-start' }}>
              <AppText variant="label" style={{ color: colors.debt }}>
                {translate('payoff.undo')}
              </AppText>
            </Tap>
          ) : null}
          {undoError ? (
            <AppText variant="small" style={{ color: colors.expense }}>
              {undoError}
            </AppText>
          ) : null}
        </Panel>
      </Reveal>
      {canPayOff ? (
        <PayOffSheet
          open={paying}
          onClose={() => setPaying(false)}
          onConfirm={payOff}
          facts={{
            title: movementTitle(loan),
            balance,
            monthly: loan.crc,
            interestSaved: futureInterest,
            installmentsLeft: left,
            account: loan.cuenta,
            dateLabel: translate('payoff.todayDate', { date: longDate(todayKey()) }),
          }}
        />
      ) : null}
      <Celebration burst={party} info={info} onDone={afterParty} />

      {annual > 0 && (
        <Reveal index={2}>
          <Panel>
            <AppText variant="label">{translate('mv.whereGoes')}</AppText>
            <StackBar parts={[{ key: 'i', value: interest, color: colors.expense }, { key: 'c', value: capital, color: colors.income }]} height={12} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <AppText variant="caption" tone="muted">
                  {translate('mv.interest')}
                </AppText>
                <AppText variant="label" tabular tone="expense">
                  {fmt.compact(interest)}
                </AppText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <AppText variant="caption" tone="muted">
                  {translate('mv.principal')}
                </AppText>
                <AppText variant="label" tabular tone="income">
                  {fmt.compact(capital)}
                </AppText>
              </View>
            </View>
            {futureInterest > 0 ? (
              <AppText variant="small" tone="muted">
                {translate('mv.futureInterest', { amount: fmt.compact(futureInterest) })}
              </AppText>
            ) : null}
          </Panel>
        </Reveal>
      )}

      <Reveal index={3}>
        <View style={{ backgroundColor: annual > 0 ? colors.debtSoft : colors.surfaceAlt, borderRadius: radius.card, padding: space.lg, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="sparkles" size={14} color={annual > 0 ? colors.debt : colors.text} />
            <AppText variant="small" style={{ fontFamily: fontFamily.bold, color: annual > 0 ? colors.debt : colors.text }}>
              {translate('mv.orkaTip')}
            </AppText>
          </View>
          <AppText variant="small">
            {loan.cancelado
              ? translate('mv.tipPaid')
              : annual <= 0
                ? translate('mv.tipZero')
                : isTop
                  ? translate('mv.tipTop', { rate: formatPercent(annual, 1), extra: fmt.compact(extra), months: savedMonths, saved: fmt.compact(savedInterest) })
                  : top && top.rate > annual
                    ? translate('mv.tipElsewhere', { extra: fmt.compact(extra), saved: fmt.compact(savedInterest), loan: movementTitle(top.loan), rate: formatPercent(top.rate, 1) })
                    : translate('mv.tipExtra', { extra: fmt.compact(extra), months: savedMonths, saved: fmt.compact(savedInterest) })}
          </AppText>
        </View>
      </Reveal>

      <Reveal index={4}>
        <Facts
          items={[
            ...(loan.origen ? [{ label: translate('mv.lender'), value: loan.origen }] : []),
            { label: translate('mv.type'), value: loan.label || translate('mv.loan') },
            { label: translate('mv.annualRate'), value: annual ? formatPercent(annual, 2) : translate('mv.zeroRate') },
            { label: translate('mv.payment'), value: fmt.money(loan.monto, loan.tipo_moneda), strong: true },
            { label: translate('breakdown.account'), value: loan.cuenta },
            { label: translate('mv.payDate'), value: longDate(loan.fecha_pago) },
            ...(loan.fecha_limite && loan.fecha_limite !== loan.fecha_pago ? [{ label: translate('mv.deadline'), value: longDate(loan.fecha_limite) }] : []),
            ...(loan.fecha_fin ? [{ label: translate('mv.lastPayment'), value: longDate(loan.fecha_fin) }] : []),
            { label: translate('mv.autoPay'), value: translate(loan.auto_pago === false ? 'mv.no' : 'mv.yes') },
          ]}
        />
      </Reveal>
    </>
  );
}
