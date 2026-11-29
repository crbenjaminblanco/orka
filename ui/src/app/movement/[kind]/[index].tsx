import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { usePeriod } from '@/api/hooks';
import type { MovementKind, PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { Ring, StackBar } from '@/kit/Charts';
import { Reveal } from '@/kit/Reveal';
import { Avatar } from '@/kit/Rows';
import { Glass, Panel } from '@/kit/Surfaces';
import { bankColor, bankInitials, bankLabel, bankOf } from '@/lib/accounts';
import { categoryMeta, PRIORITY } from '@/lib/categories';
import { daysUntil, longDate, monthYear, parseDay, shortDate } from '@/lib/dates';
import { debtAvalanche, isSettled, movementTitle, rowsOf, sum, type LoanRow, type Row } from '@/lib/finance';
import { formatPercent, toCrc } from '@/lib/format';
import { useI18n } from '@/i18n';
import { Tap } from '@/kit/Tap';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { Divider } from '@/ui/Data';
import { Screen } from '@/ui/Screen';
import { Empty, ErrorState, Loading } from '@/ui/StateView';
import { AppText } from '@/ui/Text';

const KIND_LABEL: Record<MovementKind, string> = { expense: 'Gasto', income: 'Ingreso', loan: 'Préstamo' };
const FREQ: Record<string, { label: string; perYear: number; months: number }> = {
  mensual: { label: 'Cada mes', perYear: 12, months: 1 },
  quincenal: { label: 'Cada quincena', perYear: 24, months: 0.5 },
  semanal: { label: 'Cada semana', perYear: 52, months: 0.25 },
  anual: { label: 'Cada año', perYear: 1, months: 12 },
};

export default function MovementDetail() {
  const params = useLocalSearchParams<{ kind: MovementKind; index: string; y?: string; m?: string }>();
  const now = new Date();
  const month = { year: Number(params.y) || now.getFullYear(), month: Number(params.m) || now.getMonth() + 1 };
  const { data, error, loading, refetch } = usePeriod(month);
  const title = KIND_LABEL[params.kind] ?? 'Detalle';

  if (loading) return <Screen back title={title}><Loading /></Screen>;
  if (!data) return <Screen back title={title}><ErrorState error={error} onRetry={refetch} /></Screen>;
  const rows = rowsOf(data);
  const list: Row[] = params.kind === 'income' ? rows.income : params.kind === 'loan' ? rows.loans : rows.expenses;
  const row = list[Number(params.index)];
  if (!row) {
    return (
      <Screen back title={title}>
        <Empty icon="search-outline" title="No encontramos este movimiento" body="Puede que haya cambiado en los datos. Vuelve a la lista y ábrelo de nuevo." />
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
  const { t } = useI18n();
  const fmt = useFmt();
  const meta = categoryMeta(row.categoria);
  const income = row.kind === 'income';
  const settled = isSettled(row);
  const days = daysUntil(row.fecha_pago) ?? 0;
  const bank = bankOf(row.cuenta);
  const status = settled
    ? { text: `${income ? 'Recibido' : 'Pagado'} el ${shortDate(row.fecha_pago)}`, color: colors.income, bg: colors.incomeSoft, icon: 'checkmark-circle' as const }
    : days === 0
      ? { text: 'Vence hoy', color: colors.warning, bg: colors.warningSoft, icon: 'alert-circle' as const }
      : { text: `${income ? 'Llega' : 'Vence'} en ${days} ${days === 1 ? 'día' : 'días'} · ${shortDate(row.fecha_pago)}`, color: colors.text, bg: colors.surfaceAlt, icon: 'time-outline' as const };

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
      {row.id ? (
        <Tap
          onPress={() =>
            router.push(`/record/${row.kind === 'income' ? 'income' : row.kind === 'loan' ? 'loans' : 'expenses'}/${row.id}`)
          }
          accessibilityLabel={t('record.save')}>
          <AppText variant="label">{t('record.save')}</AppText>
        </Tap>
      ) : null}

      {row.kind === 'loan' ? <LoanSections loan={row as LoanRow} data={data} /> : <FlowSections row={row} data={data} />}

      {row.nota && row.nota !== movementTitle(row) ? (
        <Reveal index={5}>
          <Panel style={{ gap: 4 }}>
            <AppText variant="caption" tone="muted">
              Nota
            </AppText>
            <AppText variant="body">{row.nota}</AppText>
          </Panel>
        </Reveal>
      ) : null}
    </>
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
          <AppText variant="label">{income ? 'Cuánto aporta' : 'Cuánto pesa'}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Ring value={share / 100} size={76} center={formatPercent(share, share < 10 ? 1 : 0)} sub={income ? 'de lo que entra' : 'de lo que sale'} color={income ? colors.income : colors.text} />
            <View style={{ flex: 1, gap: 6 }}>
              {yearly ? (
                <View>
                  <AppText variant="caption" tone="muted">
                    Al año
                  </AppText>
                  <AppText variant="label" tabular style={{ color: income ? colors.income : colors.warning }}>
                    {fmt.compact(yearly)}
                  </AppText>
                </View>
              ) : null}
              {sameCategory.length > 1 ? (
                <View>
                  <AppText variant="caption" tone="muted">
                    Todo {categoryMeta(row.categoria).label.toLowerCase()} este mes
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
                  ? `Es un gusto: si el mes viene justo, es de lo primero que puedes pausar${yearly ? ` (te ahorra ${fmt.compact(yearly)} al año)` : ''}.`
                  : row.prioridad === 'need'
                    ? 'Es necesario, pero vale la pena comparar precio una vez al año.'
                    : 'Es imprescindible: va primero en tu presupuesto.'}
              </AppText>
            </View>
          ) : null}
        </Panel>
      </Reveal>

      {upcoming.length > 0 && (
        <Reveal index={2}>
          <Panel>
            <AppText variant="label">Próximos {income ? 'ingresos' : 'cobros'}</AppText>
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
            { label: 'Categoría', value: categoryMeta(row.categoria).label },
            { label: 'Cuenta', value: row.cuenta },
            { label: 'Fecha de pago', value: longDate(row.fecha_pago) },
            ...(row.fecha_limite && row.fecha_limite !== row.fecha_pago ? [{ label: 'Fecha límite', value: longDate(row.fecha_limite) }] : []),
            { label: 'Se repite', value: row.es_recurrente ? freq?.label ?? 'Sí' : 'No, es un solo pago' },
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

function LoanSections({ loan, data }: { loan: LoanRow; data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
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

  return (
    <>
      <Reveal index={1}>
        <Panel>
          <AppText variant="label">Avance</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Ring value={total ? done / total : 0} size={92} center={`${done}/${total}`} sub="cuotas" />
            <View style={{ flex: 1, gap: 8 }}>
              <View>
                <AppText variant="caption" tone="muted">
                  Debes
                </AppText>
                <Amount amount={balance} size="md" color={colors.debt} />
              </View>
              <AppText variant="small" tone="muted">
                {loan.cancelado ? 'Ya está pagado.' : `Te faltan ${left} ${left === 1 ? 'cuota' : 'cuotas'}${loan.fecha_fin ? `, terminas en ${monthYear(loan.fecha_fin)}` : ''}.`}
              </AppText>
            </View>
          </View>
          {credit > 0 ? (
            <View style={{ gap: 6 }}>
              <StackBar parts={[{ key: 'paid', value: Math.max(0, credit - balance), color: colors.text }, { key: 'left', value: balance, color: colors.border }]} height={8} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText variant="caption" tone="muted">
                  Ya pagaste {fmt.compact(Math.max(0, credit - balance))}
                </AppText>
                <AppText variant="caption" tone="muted">
                  Crédito {fmt.compact(credit)}
                </AppText>
              </View>
            </View>
          ) : null}
        </Panel>
      </Reveal>

      {annual > 0 && (
        <Reveal index={2}>
          <Panel>
            <AppText variant="label">En qué se va esta cuota</AppText>
            <StackBar parts={[{ key: 'i', value: interest, color: colors.expense }, { key: 'c', value: capital, color: colors.income }]} height={12} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <AppText variant="caption" tone="muted">
                  Interés
                </AppText>
                <AppText variant="label" tabular tone="expense">
                  {fmt.compact(interest)}
                </AppText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <AppText variant="caption" tone="muted">
                  Baja tu deuda
                </AppText>
                <AppText variant="label" tabular tone="income">
                  {fmt.compact(capital)}
                </AppText>
              </View>
            </View>
            {futureInterest > 0 ? (
              <AppText variant="small" tone="muted">
                Si sigues igual, de aquí al final pagas {fmt.compact(futureInterest)} solo en intereses.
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
              Consejo de Orka
            </AppText>
          </View>
          <AppText variant="small">
            {loan.cancelado
              ? 'Este préstamo ya está pagado. Lo que pagabas aquí, mándalo a la deuda más cara.'
              : annual <= 0
                ? 'Es tasa cero: no te conviene adelantarlo. Si te sobra algo, abona a una deuda con intereses.'
                : isTop
                  ? `Es tu deuda más cara (${formatPercent(annual, 1)}). Si abonas ${fmt.compact(extra)} extra al mes, terminas ${savedMonths} meses antes y te ahorras unos ${fmt.compact(savedInterest)} en intereses.`
                  : top && top.rate > annual
                    ? `Abonar ${fmt.compact(extra)} extra al mes aquí te ahorraría ${fmt.compact(savedInterest)}, pero rinde más en ${movementTitle(top.loan)} (${formatPercent(top.rate, 1)}).`
                    : `Abonar ${fmt.compact(extra)} extra al mes te deja terminar ${savedMonths} meses antes y ahorrar unos ${fmt.compact(savedInterest)}.`}
          </AppText>
        </View>
      </Reveal>

      <Reveal index={4}>
        <Facts
          items={[
            ...(loan.origen ? [{ label: 'Entidad', value: loan.origen }] : []),
            { label: 'Tipo', value: loan.label || 'Préstamo' },
            { label: 'Tasa anual', value: annual ? formatPercent(annual, 2) : '0% (tasa cero)' },
            { label: 'Cuota', value: fmt.money(loan.monto, loan.tipo_moneda), strong: true },
            { label: 'Cuenta', value: loan.cuenta },
            { label: 'Fecha de pago', value: longDate(loan.fecha_pago) },
            ...(loan.fecha_limite && loan.fecha_limite !== loan.fecha_pago ? [{ label: 'Fecha límite', value: longDate(loan.fecha_limite) }] : []),
            ...(loan.fecha_fin ? [{ label: 'Última cuota', value: longDate(loan.fecha_fin) }] : []),
            { label: 'Pago automático', value: loan.auto_pago === false ? 'No' : 'Sí' },
          ]}
        />
      </Reveal>
    </>
  );
}
