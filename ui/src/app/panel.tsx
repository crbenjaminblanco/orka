import { fg, glassBlur, ink, liquid, onFg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useMe, useNeighbors, usePeriod } from '@/api/hooks';
import type { PeriodResponse } from '@/api/types';
import { useFmt } from '@/kit/Amount';
import { AntSpending } from '@/kit/AntSpending';
import { MonthPill } from '@/kit/Items';
import { ActivityStrip, ActivityTile } from '@/kit/Activity';
import { Reveal, Rise } from '@/kit/Reveal';
import { Glass, Panel, SectionTitle } from '@/kit/Surfaces';
import { OrkaAIMark } from '@/kit/TabBar';
import { Tap } from '@/kit/Tap';
import { useI18n } from '@/i18n';
import { currentMonth, dayOfMonth } from '@/lib/dates';
import { isSettled, personalBudget, rowsOf, smallSpending, sum } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { insightsFor, type Insight } from '@/lib/insights';
import { debtFreeMonth, debtLoad, monthsBetween } from '@/lib/progress';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AccountButton } from '@/ui/AccountMenu';
import { AskPrompt } from '@/ui/AskPrompt';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { AppText, Em } from '@/ui/Text';
import { Full, Grid } from '@/kit/Grid';
import { useSite } from '@/ui/useWide';
import { useIaPanel } from '@/state/IaPanel';

/** "28 de noviembre": la fecha de hoy, como en la referencia. */
function todayLabel() {
  return dayOfMonth();
}

export default function Home() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const site = useSite();
  const ia = useIaPanel();
  const { month } = useMonth();
  const query = usePeriod(month);
  const me = useMe();
  const name = me.data?.nombre ?? '';
  const { prev, next } = useNeighbors(month);
  const advice = query.data ? insightsFor(query.data, next, prev)[0] : undefined;

  const header = (
    <View style={{ gap: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <AppText accessibilityRole="header" style={{ flex: 1, fontFamily: fontFamily.semibold, fontSize: 28, lineHeight: 31, letterSpacing: -1.1, color: fg() }}>
          {t('panel.hello')}
          {name ? ',' : ''}
          {name ? '\n' : ''}
          {name ? <Em glow="aurora">{name}</Em> : null}
        </AppText>
        {site ? null : <AccountButton size={64} />}
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="small" style={{ color: ink(0.9) }}>
            {t('panel.today', { date: todayLabel() })}
          </AppText>
          <MonthPill compact />
        </View>
        <View style={{ gap: space.xs }}>
          <View style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="small" style={{ color: ink(0.9) }}>
                {t('panel.advice')}
              </AppText>
              <SeeMore label={t('panel.moreAdvice')} onPress={() => router.navigate('/assistant?consejos=1')} />
            </View>
            <AdviceLine insight={advice} text={t('insight.none')} />
          </View>
          {/* Pegado al consejo: es la forma de seguir esa idea con Orka. */}
          <Tap onPress={() => router.navigate('/assistant')} accessibilityLabel={t('panel.ask')} scale={0.98} style={{ marginTop: 10 }}>
            <View style={{ height: 50, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 16, ...liquid() }}>
              <OrkaAIMark size={22} color={fg()} spark={colors.ember} />
              <AskPrompt label={t('panel.ask')} />
            </View>
          </Tap>
        </View>
      </View>
    </View>
  );

  // En la computadora: saludo y mes en una línea, el consejo como franja. La pregunta vive en el panel de Orka IA.
  const siteHeader = (
    <View style={{ gap: space.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.lg }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Rise>
          <AppText variant="small" style={{ color: ink(0.75) }}>
            {t('panel.today', { date: todayLabel() })}
          </AppText>
          </Rise>
          <Rise line={1}>
          <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.8, color: fg() }}>
            {t('panel.hello')}
            {name ? ', ' : ''}
            {name ? <Em glow="aurora">{name}</Em> : null}
          </AppText>
          </Rise>
        </View>
        <MonthPill compact />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.md, paddingHorizontal: space.lg, borderRadius: 18, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassBorder, ...(glassBlur as object) }}>
        <Ionicons name="bulb-outline" size={20} color={colors.ember} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="caption" style={{ color: ink(0.7) }}>
            {t('panel.advice')}
          </AppText>
          <AdviceLine insight={advice} text={t('insight.none')} compact />
        </View>
        <SeeMore label={t('panel.moreAdvice')} onPress={() => router.navigate('/assistant?consejos=1')} />
      </View>
      {/* La pregunta vive en Panel: al tocarla se abre la ventana de Orka IA. */}
      <Tap onPress={() => ia.setOpen(true)} accessibilityLabel={t('panel.ask')} scale={0.99}>
        <View style={{ height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8, paddingRight: 8, ...liquid() }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...liquid('soft') }}>
            <OrkaAIMark size={20} color={fg()} spark={colors.ember} />
          </View>
          <View style={{ flex: 1 }}>
            <AskPrompt label={t('panel.ask')} />
          </View>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: fg() }}>
            <Ionicons name="arrow-up" size={18} color={onFg()} />
          </View>
        </View>
      </Tap>
    </View>
  );

  return (
    <Screen header={site ? siteHeader : header} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} />}</PeriodGate>
    </Screen>
  );
}

function Body({ data }: { data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const fmt = useFmt();
  const show = useBreakdown();
  const { month } = useMonth();
  const budget = personalBudget(data);
  const rows = rowsOf(data);
  const outgoing = [...rows.expenses, ...rows.loans];
  const pending = outgoing.filter((r) => !isSettled(r));
  const load = debtLoad(data);
  // Las cuotas pendientes vienen a hoy: la fecha se cuenta desde el mes real, no el que estás viendo.
  const today = currentMonth();
  const free = debtFreeMonth(data, today);
  const monthsLeft = free.month ? monthsBetween(today, free.month) : 0;
  const small = smallSpending(data);

  return (
    <Grid max={2}>
      {/* 1. Tu actividad, lo primero: carrusel de mosaicos con anillo de avance. */}
      <Full>
      <Reveal index={2}>
        <View style={{ gap: space.md }}>
          <SectionTitle title={t('panel.activity')} action={<SeeMore label={t('panel.seeMore')} onPress={() => router.navigate('/analysis')} />} />
          <ActivityStrip>
            <ActivityTile
              icon="pie-chart"
              glow="aurora"
              label={t('panel.installments')}
              value={`${Math.round(load.pct)}%`}
              unit={t('panel.ofSalary')}
              badge={load.healthy ? t('panel.healthy') : t('panel.high')}
              pct={load.pct}
              onPress={() => router.navigate('/accounts')}
              accessibilityLabel={t('panel.installments')}
            />
            <ActivityTile
              icon="flag"
              glow="dusk"
              label={t('panel.debtFree')}
              value={free.month ? `${monthsLeft}` : '0'}
              unit={monthsLeft === 1 ? t('panel.monthOne') : t('panel.monthMany')}
              badge={free.month ? t('panel.inYear', { year: free.month.year }) : t('panel.ready')}
              pct={free.month ? Math.max(4, 100 - (monthsLeft / 360) * 100) : 100}
              onPress={() => router.navigate('/accounts')}
              accessibilityLabel={t('panel.debtFree')}
            />
            <ActivityTile
              icon="wallet"
              glow="ocean"
              label={t('panel.available')}
              value={fmt.hidden ? '••' : fmt.compact(budget.free)}
              badge={budget.income > 0 ? t('panel.ofIncome', { pct: formatPercent((budget.free / budget.income) * 100) }) : undefined}
              pct={budget.income > 0 ? (budget.free / budget.income) * 100 : 0}
              onPress={() => router.navigate('/analysis')}
              accessibilityLabel={t('panel.available')}
            />
            <ActivityTile
              icon="cafe"
              glow="ember"
              label={t('panel.small')}
              value={fmt.hidden ? '••' : fmt.compact(small.monthly)}
              unit={t('panel.perMonth')}
              badge={t('panel.payments', { count: small.all.length })}
              pct={budget.income > 0 ? (small.monthly / budget.income) * 100 : 0}
              onPress={() => show({ title: t('panel.smallTitle'), subtitle: t('panel.smallYear', { amount: fmt.compact(small.yearly) }), rows: small.all, groupBy: 'category', groups: ['category', 'account', 'priority'] })}
              accessibilityLabel={t('panel.small')}
            />
          </ActivityStrip>
        </View>
      </Reveal>
      </Full>

      {/* 2. Entra contra sale, y lo que te queda. */}
      <Reveal index={0}>
        <Tap
          onPress={() =>
            show({
              title: t('panel.where'),
              subtitle: t('panel.whereSub', { income: fmt.compact(budget.income) }),
              rows: outgoing,
              groupBy: 'kind',
              groups: ['kind', 'account', 'category', 'priority'],
            })
          }
          accessibilityLabel={t('panel.where')}
          scale={0.98}>
          <Glass style={{ gap: space.md }}>
            {/* Como la barra de almacenamiento de Ajustes: lo que te queda arriba, grande; debajo una
                sola barra con lo que sale y lo que queda, y la leyenda con entra y sale. */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <AppText variant="small" tone="muted">
                {t('panel.liquidity')}
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={colors.subtle} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
              <AppText tabular numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 38, lineHeight: 44, letterSpacing: -1, color: budget.free >= 0 ? colors.text : colors.expense }}>
                {fmt.money(Math.abs(budget.free))}
              </AppText>
              {budget.income > 0 && budget.free > 0 ? (
                <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, ...liquid('soft'), justifyContent: 'center' }}>
                  <AppText style={{ fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16, color: fg() }}>
                    {formatPercent((budget.free / budget.income) * 100)}
                  </AppText>
                </View>
              ) : null}
            </View>
            {(() => {
              const spent = Math.max(0, budget.income - budget.free);
              const scale = Math.max(budget.income, spent, 1);
              const outPct = (spent / scale) * 100;
              return (
                <>
                  <View style={{ flexDirection: 'row', height: 10, gap: 3 }}>
                    <View style={{ width: `${outPct}%`, borderRadius: 5, backgroundColor: colors.expense }} />
                    {budget.free > 0 ? <View style={{ flex: 1, borderRadius: 5, backgroundColor: colors.income }} /> : null}
                  </View>
                  <View style={{ flexDirection: 'row', gap: space.lg }}>
                    {[
                      { label: t('panel.in'), value: budget.income, color: colors.income },
                      { label: t('panel.out'), value: spent, color: colors.expense },
                    ].map((r) => (
                      <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: r.color }} />
                        <AppText variant="small" tone="muted">
                          {r.label}
                        </AppText>
                        <AppText variant="small" tabular style={{ fontFamily: fontFamily.semibold }}>
                          {fmt.compact(r.value)}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </>
              );
            })()}
          </Glass>
        </Tap>
      </Reveal>

      {/* 4. Dónde se escapa la plata: simulador de gastos hormiga. */}
      <Reveal index={3}>
        <AntSpending data={data} />
      </Reveal>

      {/* 5. Lo que falta pagar: una fila de lista suelta, como en Ajustes, con separador fino arriba.
          Con todo pagado deja de ser botón: es un estado en verde, a opacidad completa. */}
      <Reveal index={4}>
        {pending.length ? (
          <Tap
            onPress={() => show({ title: t('panel.pendingTitle'), subtitle: t('panel.pendingSub'), rows: pending })}
            accessibilityLabel={t('panel.pending')}
            scale={0.98}>
            <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Ionicons name="time-outline" size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <AppText variant="label">{t('panel.pending')}</AppText>
                <AppText variant="caption" tone="muted">
                  {t(pending.length === 1 ? 'panel.pendingOne' : 'panel.pendingMany', { count: pending.length })}
                </AppText>
              </View>
              <AppText variant="label" tabular>
                {fmt.compact(sum(pending))}
              </AppText>
              <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
            </Panel>
          </Tap>
        ) : (
          <View accessible accessibilityLabel={t('panel.allPaid')}>
            <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.incomeSoft, borderRadius: radius.card }}>
              <Ionicons name="checkmark-done-circle" size={24} color={colors.income} />
              <View style={{ flex: 1 }}>
                <AppText variant="label" style={{ color: colors.income }}>
                  {t('panel.allPaid')}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {t('panel.nothingLeft')}
                </AppText>
              </View>
            </Panel>
          </View>
        )}
      </Reveal>
    </Grid>
  );
}

/** Enlace "Ver más" de los títulos de sección, en blanco sobre el fondo (como la referencia). */
function SeeMore({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} scale={0.95} hitSlop={10}>
      <AppText variant="small" style={{ color: ink(0.9) }}>
        {label}
      </AppText>
    </Tap>
  );
}

/**
 * El consejo del día no es una tarjeta: es una frase, entre comillas, dicha por el asesor.
 * El detalle y el resto viven en Orka IA.
 */
function AdviceLine({ insight, text, compact }: { insight?: Insight; text?: string; compact?: boolean }) {
  const line = insight?.advice ?? text ?? '';
  const go = insight ? () => router.navigate(insight.action ? insight.action.href : '/assistant') : () => router.navigate('/assistant');
  return (
    <Tap onPress={go} accessibilityLabel={line} scale={0.99}>
      <AppText style={{ fontFamily: fontFamily.light, fontSize: compact ? 17 : 20, lineHeight: compact ? 24 : 28, letterSpacing: -0.3, color: fg() }}>{`“${line}”`}</AppText>
    </Tap>
  );
}
