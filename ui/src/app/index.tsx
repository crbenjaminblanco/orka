import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useMe, useNeighbors, usePeriod } from '@/api/hooks';
import type { PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { ActionPill, IconCircle } from '@/kit/Buttons';
import { InsightCard } from '@/kit/InsightCard';
import { MonthPill, MovementItem } from '@/kit/Items';
import { Reveal } from '@/kit/Reveal';
import { Stat } from '@/kit/Stat';
import { Avatar, GroupLabel } from '@/kit/Rows';
import { Glass, Panel, SectionTitle, Sheet } from '@/kit/Surfaces';
import { Tap } from '@/kit/Tap';
import { bankColor, bankInitials, bankLabel } from '@/lib/accounts';
import { monthLabel } from '@/lib/dates';
import { byBank, isSettled, movementTitle, personalBudget, rowsOf, smallSpending, sum } from '@/lib/finance';
import { insightsFor } from '@/lib/insights';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { usePrivacy } from '@/state/Privacy';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { OrkaTile } from '@/ui/Brand';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { Empty } from '@/ui/StateView';
import { AppText } from '@/ui/Text';

export default function Home() {
  const { colors } = useAppTheme();
  const { month } = useMonth();
  const query = usePeriod(month);
  const me = useMe();
  const { hidden, toggle } = usePrivacy();
  const name = me.data?.nombre ?? '';

  const header = (
    <View style={{ gap: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <OrkaTile size={30} />
        <AppText style={{ fontFamily: fontFamily.bold, fontSize: 19, flex: 1, color: colors.text }}>orka</AppText>
        <IconCircle icon={hidden ? 'eye-off-outline' : 'eye-outline'} label={hidden ? 'Mostrar montos' : 'Ocultar montos'} onPress={toggle} />
        <Tap onPress={() => router.push('/more')} accessibilityLabel="Tu perfil y ajustes" scale={0.92}>
          <Avatar initials={(name[0] ?? 'O').toUpperCase()} color="#0E1116" size={44} />
        </Tap>
      </View>
      <View style={{ gap: 2 }}>
        <AppText variant="small" tone="muted">
          Tu resumen de {monthLabel(month, false).toLowerCase()}
        </AppText>
        <AppText variant="title" numberOfLines={1}>
          {name ? `Hola, ${name}` : 'Hola'}
        </AppText>
      </View>
    </View>
  );

  return (
    <Screen header={header} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} />}</PeriodGate>
    </Screen>
  );
}

type Filter = 'pending' | 'paid' | 'income';

function Body({ data }: { data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const show = useBreakdown();
  const { month, isCurrent } = useMonth();
  const { prev, next } = useNeighbors(month);
  const budget = personalBudget(data);
  const rows = rowsOf(data);
  const outgoing = [...rows.expenses, ...rows.loans];
  const pending = outgoing.filter((r) => !isSettled(r));
  const paid = outgoing.filter(isSettled);
  const [filter, setFilter] = useState<Filter>(isCurrent && pending.length ? 'pending' : 'paid');
  const insights = insightsFor(data, next, prev);
  const small = smallSpending(data);
  const list = filter === 'pending' ? pending : filter === 'paid' ? paid : rows.income;
  const groups = byBank(list);

  return (
    <>
      <Reveal index={0}>
        <Glass>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(14,17,22,0.06)', borderRadius: 999, paddingHorizontal: 10, height: 30 }}>
              <AppText style={{ fontSize: 13 }}>₡</AppText>
              <AppText variant="caption" style={{ fontFamily: fontFamily.bold }}>
                CRC
              </AppText>
            </View>
            <MonthPill />
          </View>
          <Stat
            label={budget.free >= 0 ? 'Disponible este mes' : 'Te falta este mes'}
            onPress={() =>
              show({
                title: 'A dónde va lo que entra',
                subtitle: `De ${fmt.compact(budget.income)} de salario, esto es lo que sale este mes. Lo que sobra es tu disponible.`,
                rows: outgoing,
                groupBy: 'kind',
                groups: ['kind', 'account', 'category', 'priority'],
              })
            }
            style={{ gap: 4 }}>
            <Amount amount={budget.free} size="display" color={budget.free >= 0 ? colors.text : colors.expense} />
          </Stat>
          <View style={{ flexDirection: 'row', gap: space.lg }}>
            <Stat
              label="Salario neto"
              style={{ flex: 1 }}
              onPress={() => show({ title: 'Salario del mes', subtitle: 'Tus quincenas, ya con rebajas de CCSS y renta.', rows: rows.income.filter((r) => !r.propiedad), groups: ['account', 'category'] })}>
              <AppText variant="label" tabular>
                {fmt.compact(budget.income)}
              </AppText>
            </Stat>
            <Stat
              label="Falta pagar"
              style={{ flex: 1 }}
              onPress={() => show({ title: 'Lo que falta pagar', subtitle: 'Pagos con fecha de aquí a fin de mes.', rows: pending })}>
              <AppText variant="label" tabular>
                {fmt.compact(sum(pending))}
              </AppText>
            </Stat>
            <Stat
              label="Propiedades"
              style={{ flex: 1 }}
              onPress={() =>
                show({
                  title: 'Costos de tus propiedades',
                  subtitle: `El alquiler entra ${fmt.compact(sum(rows.income.filter((r) => !!r.propiedad)))}; esto es lo que cuestan. La diferencia la pones tú.`,
                  rows: outgoing.filter((r) => !!r.propiedad),
                  groupBy: 'kind',
                  groups: ['kind', 'category', 'account'],
                })
              }>
              <AppText variant="label" tabular style={{ color: budget.propertyNet < 0 ? colors.debt : colors.income }}>
                {budget.propertyNet < 0 ? '−' : '+'}
                {fmt.compact(Math.abs(budget.propertyNet))}
              </AppText>
            </Stat>
          </View>
        </Glass>
      </Reveal>

      <Reveal index={1}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <ActionPill label="Por pagar" icon="time-outline" dark={filter === 'pending'} onPress={() => setFilter('pending')} />
          <ActionPill label="Pagado" icon="checkmark-circle-outline" dark={filter === 'paid'} onPress={() => setFilter('paid')} />
          <ActionPill label="Ingresos" icon="cash-outline" dark={filter === 'income'} onPress={() => setFilter('income')} />
        </View>
      </Reveal>

      {insights.length > 0 && (
        <Reveal index={2}>
          <View style={{ gap: space.md }}>
            <SectionTitle
              title="Orka te recomienda"
              action={
                <Tap onPress={() => router.navigate('/assistant')} accessibilityLabel="Ver todas las recomendaciones" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name="sparkles" size={14} color={colors.text} />
                  <AppText variant="small" style={{ fontFamily: fontFamily.bold }}>
                    Ver todo
                  </AppText>
                </Tap>
              }
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={288}
              decelerationRate="fast"
              style={{ marginHorizontal: -space.lg }}
              contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
              {insights.slice(0, 5).map((i) => (
                <InsightCard key={i.id} insight={i} width={276} />
              ))}
            </ScrollView>
          </View>
        </Reveal>
      )}

      {small.all.length > 0 && (
        <Reveal index={3}>
          <Tap
            onPress={() =>
              show({
                title: 'Suscripciones y gastos hormiga',
                subtitle: `Pagos chicos que se repiten. Al año suman ${fmt.compact(small.yearly)}.`,
                rows: small.all,
                groupBy: 'category',
                groups: ['category', 'account', 'priority'],
              })
            }
            accessibilityLabel={`Suscripciones y gastos hormiga: ${fmt.compact(small.monthly)} al mes. Ver distribución`}
            scale={0.98}>
            <Panel>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="cafe-outline" size={19} color={colors.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="label">Suscripciones y gastos hormiga</AppText>
                  <AppText variant="caption" tone="muted">
                    {small.subscriptions.length} suscripciones · {small.ants.length} pagos chicos
                  </AppText>
                </View>
                <Ionicons name="pie-chart-outline" size={16} color={colors.subtle} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <View>
                  <Amount amount={small.monthly} size="md" />
                  <AppText variant="caption" tone="muted">
                    al mes
                  </AppText>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <AppText variant="label" tabular style={{ color: colors.warning }}>
                    {fmt.compact(small.yearly)}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    al año
                  </AppText>
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {small.all.slice(0, 6).map((r) => (
                  <View key={`${r.kind}-${r.index}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceAlt, borderRadius: 999, paddingHorizontal: 10, height: 28 }}>
                    <AppText variant="caption" style={{ fontFamily: fontFamily.semibold }} numberOfLines={1}>
                      {movementTitle(r)}
                    </AppText>
                    <AppText variant="caption" tone="muted" tabular>
                      {fmt.money(r.monto, r.tipo_moneda)}
                    </AppText>
                  </View>
                ))}
              </View>
              {small.subscriptions[0] ? (
                <AppText variant="small" tone="muted">
                  Si dejas {movementTitle(small.subscriptions[0])}, te ahorras {fmt.compact(small.subscriptions[0].crc * 12)} al año. Revisa cuáles no usaste este mes.
                </AppText>
              ) : null}
            </Panel>
          </Tap>
        </Reveal>
      )}

      <Reveal index={4}>
        <Sheet
          title={filter === 'pending' ? 'Por pagar' : filter === 'paid' ? 'Ya pagado' : 'Ingresos'}
          right={
            <Tap
              onPress={() => show({ title: filter === 'pending' ? 'Lo que falta pagar' : filter === 'paid' ? 'Lo que ya pagaste' : 'Lo que entra', rows: list })}
              accessibilityLabel="Ver distribución"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <AppText variant="label" tabular style={{ color: filter === 'income' ? colors.income : colors.text }}>
                {fmt.money(sum(list))}
              </AppText>
              <Ionicons name="pie-chart-outline" size={15} color={colors.subtle} />
            </Tap>
          }>
          {groups.length === 0 ? (
            <Empty
              icon={filter === 'pending' ? 'checkmark-done-outline' : 'receipt-outline'}
              title={filter === 'pending' ? 'Todo pagado' : 'Nada todavía'}
              body={filter === 'pending' ? 'No te queda ningún pago este mes.' : 'Cuando pase la fecha de un pago, aparece aquí.'}
            />
          ) : (
            groups.map((g) => (
              <View key={g.bank}>
                <GroupLabel
                  left={
                    <>
                      <Avatar initials={bankInitials(g.bank)} color={bankColor(g.bank)} size={22} />
                      <AppText variant="caption" tone="muted" style={{ fontSize: 13 }}>
                        {bankLabel(g.bank)}
                      </AppText>
                    </>
                  }
                  right={fmt.money(g.total)}
                />
                {g.rows.map((r, i) => (
                  <View key={`${r.kind}-${r.index}`} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
                    <MovementItem row={r} />
                  </View>
                ))}
              </View>
            ))
          )}
        </Sheet>
      </Reveal>
    </>
  );
}
