import { ink, fg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import { useAccounts, useNeighbors, usePeriod } from '@/api/hooks';
import type { Account, PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { BankCard } from '@/kit/BankCard';
import { QuickAction } from '@/kit/Buttons';
import { Ring } from '@/kit/Charts';
import { LoanItem, MonthPill, MovementItem } from '@/kit/Items';
import { Reveal } from '@/kit/Reveal';
import { Avatar, GroupLabel } from '@/kit/Rows';
import { Stat } from '@/kit/Stat';
import { Tap } from '@/kit/Tap';
import { Panel, Sheet } from '@/kit/Surfaces';
import { translate, useI18n } from '@/i18n';
import { useSite } from '@/ui/useWide';
import { ALL_BANKS, bankColor, bankInitials, bankLabel, bankOf } from '@/lib/accounts';
import { isSettled, rowsOf, startingNext, sum, type LoanRow, type Row } from '@/lib/finance';
import { formatPercent, plural, toCrc } from '@/lib/format';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { OnBg, useAppTheme } from '@/theme/ThemeProvider';
import { layout, space } from '@/theme/tokens';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const done = (l: LoanRow) => !!l.cancelado || (l.saldo_pendiente ?? 0) <= 0.01 || (!!l.cuotas_totales && l.cuota_numero === l.cuotas_totales);

function typeLabel(a?: Account) {
  if (!a) return translate('record.account');
  return a.tipo === 'credito' ? translate('accounts.credit') : a.tipo === 'debito' ? translate('accounts.debit') : translate('accounts.cash');
}

export default function Accounts() {
  const { t } = useI18n();
  const { month } = useMonth();
  const query = usePeriod(month);
  return (
    <Screen title={t('accounts.title')} header={<MonthPill />} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} />}</PeriodGate>
    </Screen>
  );
}

type Bank = { bank: string; rows: Row[]; loans: LoanRow[]; starting: LoanRow[]; month: number; paid: number; debt: number };

function Body({ data }: { data: PeriodResponse }) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const show = useBreakdown();
  const { month } = useMonth();
  const { next } = useNeighbors(month);
  const accounts = useAccounts().data ?? [];
  const { width } = useWindowDimensions();
  const site = useSite();
  // Teléfono: la tarjeta deja ver la siguiente. Computadora: tres por fila.
  const cardWidth = site ? (Math.min(width, layout.siteMax) - space.xxl * 2 - space.md * 2) / 3 : Math.min(width, layout.appMax) - space.lg * 2 - 24;
  const [index, setIndex] = useState(0);
  const carousel = useRef<ScrollViewInstance>(null);
  const rate = data.fx?.venta;
  const rows = rowsOf(data);
  const starting = startingNext(data, next);
  const balance = (l: LoanRow) => toCrc(l.saldo_pendiente ?? 0, l.tipo_moneda, rate);

  const map = new Map<string, Bank>();
  const get = (bank: string) => {
    const b = map.get(bank) ?? { bank, rows: [], loans: [], starting: [], month: 0, paid: 0, debt: 0 };
    map.set(bank, b);
    return b;
  };
  for (const r of rows.expenses) get(bankOf(r.cuenta)).rows.push(r);
  for (const l of rows.loans as LoanRow[]) get(bankOf(l.cuenta)).loans.push(l);
  for (const l of starting) get(bankOf(l.cuenta)).starting.push(l);
  for (const b of map.values()) {
    const all = [...b.rows, ...b.loans];
    b.month = sum(all);
    b.paid = sum(all.filter(isSettled));
    b.debt = [...b.loans.filter((l) => !done(l)), ...b.starting].reduce((s, l) => s + balance(l), 0);
    b.rows.sort((x, y) => y.crc - x.crc);
    b.loans.sort((x, y) => y.crc - x.crc);
  }
  // Primero las tarjetas con deuda de consumo; la hipoteca vive en Inversiones.
  const consumerDebt = (b: Bank) => [...b.loans.filter((l) => !done(l) && !l.propiedad), ...b.starting].reduce((s, l) => s + balance(l), 0);
  const banks = [...map.values()].sort((a, b) => consumerDebt(b) - consumerDebt(a) || b.month - a.month);
  // La primera tarjeta es "todas": por defecto se ve todo junto; al elegir un banco se filtra.
  const all: Bank = {
    bank: ALL_BANKS,
    rows: banks.flatMap((b) => b.rows).sort((x, y) => y.crc - x.crc),
    loans: banks.flatMap((b) => b.loans).sort((x, y) => y.crc - x.crc),
    starting: banks.flatMap((b) => b.starting),
    month: banks.reduce((t, b) => t + b.month, 0),
    paid: banks.reduce((t, b) => t + b.paid, 0),
    debt: banks.reduce((t, b) => t + consumerDebt(b), 0),
  };
  const cards = [all, ...banks];
  const sel = cards[Math.min(index, cards.length - 1)];
  const isAll = sel?.bank === ALL_BANKS;
  const pick = (i: number) => {
    setIndex(i);
    carousel.current?.scrollTo({ x: i * (cardWidth + space.md), animated: true });
  };
  const consumer = banks.reduce((s, b) => s + [...b.loans.filter((l) => !done(l) && !l.propiedad), ...b.starting].reduce((t, l) => t + balance(l), 0), 0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + space.md));
    if (i !== index) setIndex(Math.max(0, Math.min(cards.length - 1, i)));
  };

  if (!sel) return null;
  // Saldo real de las tarjetas según el banco (incluye los cobros automáticos del corte).
  const withBalance = accounts.filter((a) => a.saldo_actual);
  const cardsTotal = withBalance.reduce((t, a) => t + (a.saldo_actual?.CRC ?? 0) + toCrc(a.saldo_actual?.USD ?? 0, 'USD', rate), 0);
  const allBalance = withBalance.length
    ? {
        CRC: withBalance.reduce((t, a) => t + (a.saldo_actual?.CRC ?? 0), 0),
        USD: withBalance.reduce((t, a) => t + (a.saldo_actual?.USD ?? 0), 0),
        fecha: withBalance.map((a) => a.saldo_actual?.fecha ?? '').sort().pop() ?? '',
      }
    : undefined;
  const account = accounts.find((a) => a.nombre === sel.bank);
  const active = sel.loans.filter((l) => !done(l));
  const paidLoans = sel.loans.filter(done);
  const pct = sel.month > 0 ? sel.paid / sel.month : 1;

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <AddChip label={t('record.expense')} href="/record/expenses/new" />
        <AddChip label={t('record.income')} href="/record/income/new" />
        <AddChip label={t('record.loan')} href="/record/loans/new" />
        <AddChip label={t('record.accountNew')} href={account?.id && !isAll ? `/record/accounts/${account.id}` : '/record/accounts/new'} />
      </View>
      <Reveal index={0}>
        {/* Cifras directo sobre el fondo: en blanco para que se lean. */}
        <OnBg>
        <View style={{ flexDirection: 'row', gap: space.lg, paddingHorizontal: 2 }}>
          {withBalance.length > 0 && (
            <Stat
              label={t('accounts.onCards')}
              style={{ flex: 1 }}
              onPress={() =>
                show({
                  title: t('accounts.cardsTitle'),
                  subtitle: t('accounts.cardsSub', { list: withBalance.map((a) => `${bankLabel(a.nombre)} ${fmt.compact((a.saldo_actual?.CRC ?? 0) + toCrc(a.saldo_actual?.USD ?? 0, 'USD', rate))}`).join(', ') }),
                  rows: [...rows.expenses, ...rows.loans].filter((r) => withBalance.some((a) => a.nombre === bankOf(r.cuenta))),
                  groups: ['account', 'kind', 'category'],
                })
              }>
              <Amount amount={cardsTotal} size="md" />
            </Stat>
          )}
          <Stat
            label={t('accounts.financing')}
            style={{ flex: 1 }}
            onPress={() =>
              show({
                title: t('accounts.consumerTitle'),
                subtitle: t('accounts.consumerSub'),
                rows: banks.flatMap((b) => [...b.loans.filter((l) => !done(l) && !l.propiedad), ...b.starting]),
                measure: (r) => balance(r as LoanRow),
                groups: ['account', 'category'],
              })
            }>
            <Amount amount={consumer} size="md" color={colors.debt} />
          </Stat>

        </View>
        </OnBg>
      </Reveal>

      <Reveal index={1}>
        {/* En la computadora caben todas: cuadrícula de tarjetas, sin carrusel ni puntos. */}
        {site ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {cards.map((b, i) => {
            const a = accounts.find((x) => x.nombre === b.bank);
            return (
              <Tap key={b.bank} onPress={() => pick(i)} accessibilityLabel={`Ver ${bankLabel(b.bank)}`} accessibilityState={{ selected: i === index }} scale={0.98}>
              <BankCard
                key={b.bank}
                bank={b.bank}
                type={b.bank === ALL_BANKS ? `${banks.length} cuentas y tarjetas` : typeLabel(a)}
                debt={b.debt}
                month={b.month}
                schedule={a?.tipo === 'credito' && a.fecha_corte ? `${a.fecha_corte} y ${a.fecha_pago}` : undefined}
                width={cardWidth}
                selected={i === index}
                card={a?.tarjeta}
                balance={b.bank === ALL_BANKS ? allBalance : a?.saldo_actual}
              />
              </Tap>
            );
          })}
          </View>
        ) : (
        <ScrollView
            ref={carousel}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + space.md}
            decelerationRate="fast"
            onScroll={onScroll}
            scrollEventThrottle={32}
            style={{ marginHorizontal: -space.lg }}
            contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
            {cards.map((b, i) => {
              const a = accounts.find((x) => x.nombre === b.bank);
              return (
                <Tap key={b.bank} onPress={() => pick(i)} accessibilityLabel={`Ver ${bankLabel(b.bank)}`} accessibilityState={{ selected: i === index }} scale={0.98}>
                <BankCard
                  key={b.bank}
                  bank={b.bank}
                  type={b.bank === ALL_BANKS ? `${banks.length} cuentas y tarjetas` : typeLabel(a)}
                  debt={b.debt}
                  month={b.month}
                  schedule={a?.tipo === 'credito' && a.fecha_corte ? `${a.fecha_corte} y ${a.fecha_pago}` : undefined}
                  width={cardWidth}
                  selected={i === index}
                  card={a?.tarjeta}
                  balance={b.bank === ALL_BANKS ? allBalance : a?.saldo_actual}
                />
                </Tap>
              );
            })}
        </ScrollView>
        )}
        {site ? null : (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: space.md }}>
          {cards.map((b, i) => (
            <View key={b.bank} style={{ width: i === index ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === index ? fg() : ink(0.4) }} />
          ))}
        </View>
        )}
      </Reveal>

      <Reveal index={2}>
        <OnBg>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <QuickAction icon="receipt-outline" label={t('accounts.expenses')} badge={String(sel.rows.length)} />
          <QuickAction icon="card-outline" label={t('accounts.loans')} badge={String(active.length + sel.starting.length)} />
          <QuickAction icon="analytics-outline" label={t('analysis.title')} onPress={() => router.navigate('/analysis')} />
        </View>
        </OnBg>
      </Reveal>

      <Reveal index={3}>
        <Tap
          onPress={() => show({ title: t('accounts.charges', { bank: bankLabel(sel.bank) }), subtitle: t('accounts.chargesSub'), rows: [...sel.rows, ...sel.loans], groupBy: 'kind', groups: ['kind', 'category'] })}
          accessibilityLabel={translate('accounts.seeBreakdown', { bank: bankLabel(sel.bank) })}
          scale={0.98}>
        <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Ring value={pct} center={formatPercent(pct * 100)} sub="pagado" color={colors.income} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="label">{isAll ? t('accounts.all') : account ? typeLabel(account) : bankLabel(sel.bank)}</AppText>
            <AppText variant="small" tone="muted">
              {fmt.compact(sel.paid)} de {fmt.compact(sel.month)}
            </AppText>
            {sel.month - sel.paid > 0 ? (
              <AppText variant="small" style={{ color: colors.text }}>
                {translate('accounts.missing', { amount: fmt.compact(sel.month - sel.paid) })}
              </AppText>
            ) : (
              <AppText variant="small" tone="income">
                {t('accounts.upToDate')}
              </AppText>
            )}
          </View>
          <Ionicons name="pie-chart-outline" size={18} color={colors.subtle} />
        </Panel>
        </Tap>
      </Reveal>

      {(active.length > 0 || sel.starting.length > 0) && (
        <Sheet title={t('accounts.loans')} right={<AppText variant="small" tone="muted">{plural(active.length + sel.starting.length, t('accounts.activeOne'), t('accounts.activeMany'))}</AppText>}>
          {grouped(
            [...active.map((l) => ({ l, first: false })), ...sel.starting.map((l) => ({ l, first: true }))],
            (x) => x.l.cuenta,
            (x) => x.l.crc,
          ).map((g) => (
            <View key={g.bank}>
              {isAll && <BankLabelRow bank={g.bank} total={g.total} />}
              {g.items.map(({ l, first }, i) => (
                <View key={`${first}-${l.index}`} style={{ borderTopWidth: i === 0 ? 0 : 0.5, borderTopColor: colors.border }}>
                  <LoanItem loan={l} balance={balance(l)} first={first} />
                </View>
              ))}
            </View>
          ))}
        </Sheet>
      )}

      {sel.rows.length > 0 && (
        <Sheet title={t('accounts.expenses')} right={<AppText variant="label" tabular>{fmt.money(sum(sel.rows))}</AppText>}>
          {grouped(sel.rows, (r) => r.cuenta, (r) => r.crc).map((g) => (
            <View key={g.bank}>
              {isAll && <BankLabelRow bank={g.bank} total={g.total} />}
              {g.items.map((r, i) => (
                <View key={r.index} style={{ borderTopWidth: i === 0 ? 0 : 0.5, borderTopColor: colors.border }}>
                  <MovementItem row={r} />
                </View>
              ))}
            </View>
          ))}
        </Sheet>
      )}

      {paidLoans.length > 0 && (
        <AppText variant="small" tone="muted" style={{ textAlign: 'center' }}>
          {plural(paidLoans.length, t('accounts.paidOne'), t('accounts.paidMany'))} {isAll ? t('accounts.thisMonth') : t('accounts.onThis')}.
        </AppText>
      )}
    </>
  );
}

function AddChip({ label, href }: { label: string; href: string }) {
  return (
    <Link href={href as never}>
      <View style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: ink(0.14) }}>
        <AppText variant="label">{label}</AppText>
      </View>
    </Link>
  );
}

/** Agrupa por banco (para la vista de todas las cuentas), grupos y filas de mayor a menor. */
function grouped<T>(items: T[], cuentaOf: (x: T) => string, valueOf: (x: T) => number) {
  const map = new Map<string, T[]>();
  for (const x of items) {
    const b = bankOf(cuentaOf(x));
    map.set(b, [...(map.get(b) ?? []), x]);
  }
  return [...map.entries()]
    .map(([bank, list]) => ({ bank, items: list.sort((a, b) => valueOf(b) - valueOf(a)), total: list.reduce((s, x) => s + valueOf(x), 0) }))
    .sort((a, b) => b.total - a.total);
}

function BankLabelRow({ bank, total }: { bank: string; total: number }) {
  const fmt = useFmt();
  return (
    <GroupLabel
      left={
        <>
          <Avatar initials={bankInitials(bank)} color={bankColor(bank)} size={22} />
          <AppText variant="caption" tone="muted" style={{ fontSize: 13 }}>
            {bankLabel(bank)}
          </AppText>
        </>
      }
      right={fmt.money(total)}
    />
  );
}
