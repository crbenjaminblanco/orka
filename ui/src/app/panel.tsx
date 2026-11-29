import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useMe, useNeighbors, usePeriod } from '@/api/hooks';
import type { PeriodResponse } from '@/api/types';
import { useFmt } from '@/kit/Amount';
import { AntSpending } from '@/kit/AntSpending';
import { IconCircle } from '@/kit/Buttons';
import { MonthPill } from '@/kit/Items';
import { ActivityStrip, ActivityTile } from '@/kit/Activity';
import { Reveal } from '@/kit/Reveal';
import { Avatar } from '@/kit/Rows';
import { Glass, Panel, SectionTitle } from '@/kit/Surfaces';
import { OrkaAIMark } from '@/kit/TabBar';
import { Tap } from '@/kit/Tap';
import { currentMonth, monthLabel } from '@/lib/dates';
import { isSettled, personalBudget, rowsOf, smallSpending, sum } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { insightsFor, type Insight } from '@/lib/insights';
import { debtFreeMonth, debtLoad, monthsBetween } from '@/lib/progress';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { usePrivacy } from '@/state/Privacy';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { OrkaMark } from '@/ui/Brand';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { AppText, Em } from '@/ui/Text';

/** "28 de noviembre": la fecha de hoy, como en la referencia. */
function todayLabel() {
  const d = new Date();
  const m = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][d.getMonth()];
  return `${d.getDate()} de ${m}`;
}

export default function Home() {
  const { colors } = useAppTheme();
  const { month } = useMonth();
  const query = usePeriod(month);
  const me = useMe();
  const { hidden, toggle } = usePrivacy();
  const name = me.data?.nombre ?? '';
  const { prev, next } = useNeighbors(month);
  const advice = query.data ? insightsFor(query.data, next, prev)[0] : undefined;

  const header = (
    <View style={{ gap: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <OrkaMark size={26} />
        <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 18, flex: 1, color: '#FFFFFF' }}>orka</AppText>
        <IconCircle icon={hidden ? 'eye-off-outline' : 'eye-outline'} label={hidden ? 'Mostrar montos' : 'Ocultar montos'} onPress={toggle} />
        <Tap onPress={() => router.push('/more')} accessibilityLabel="Tu perfil y ajustes" scale={0.92}>
          <Avatar initials={(name[0] ?? 'O').toUpperCase()} color={colors.deepFrom} size={40} />
        </Tap>
      </View>
      {/* Saludo como la referencia: frase en peso ligero y gris, con el nombre en seminegrita y tinta. */}
      <View style={{ gap: space.md }}>
        <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.light, fontSize: 24, lineHeight: 32, letterSpacing: -0.5, color: 'rgba(255,255,255,0.92)' }}>
          Hola{name ? ',' : ''}
          {name ? (
            <>
              {'\n'}
              <Em>{name}</Em>
            </>
          ) : null}
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="small" style={{ color: 'rgba(255,255,255,0.9)' }}>
            Hoy, {todayLabel()}
          </AppText>
          <MonthPill compact />
        </View>
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText variant="small" style={{ color: 'rgba(255,255,255,0.9)' }}>
              Consejo del día
            </AppText>
            <SeeMore label="Ver más consejos" onPress={() => router.navigate('/assistant?consejos=1')} />
          </View>
          <AdviceLine insight={advice} text="Nada urgente este mes." />
        </View>
        {/* Barra de pregunta (en la referencia, el buscador): abre Orka IA. */}
        <Tap onPress={() => router.navigate('/assistant')} accessibilityLabel="Pregúntale a Orka" scale={0.98}>
          {/* Se ve como un campo de texto de iOS (no como un control para deslizar): ícono en línea y
              texto de ejemplo, sin botones. */}
          <View style={{ height: 50, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 16, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)' }}>
            <OrkaAIMark size={22} color="#FFFFFF" spark={colors.ember} />
            <AppText variant="body" numberOfLines={1} style={{ flex: 1, color: 'rgba(255,255,255,0.85)' }}>
              Pregúntale a Orka…
            </AppText>
          </View>
        </Tap>
      </View>
    </View>
  );

  return (
    <Screen header={header} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} />}</PeriodGate>
    </Screen>
  );
}

function Body({ data }: { data: PeriodResponse }) {
  const { colors } = useAppTheme();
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
    <>
      {/* 1. Tu actividad, lo primero: carrusel de mosaicos con anillo de avance. */}
      <Reveal index={2}>
        <View style={{ gap: space.md }}>
          <SectionTitle title={<>Tu <Em>actividad</Em></>} action={<SeeMore onPress={() => router.navigate('/analysis')} />} />
          {/* Carrusel de mosaicos, como "Today's stats" de la referencia. */}
          <ActivityStrip>
            <ActivityTile
              icon="pie-chart"
              label="Cuotas"
              value={`${Math.round(load.pct)}%`}
              unit="del salario"
              badge={load.healthy ? 'Bien' : 'Alto'}
              pct={load.pct}
              onPress={() => router.navigate('/accounts')}
              accessibilityLabel={`Cuotas: ${formatPercent(load.pct)} de tu salario, meta ${load.target}%`}
            />
            <ActivityTile
              icon="flag"
              label="Sin deudas en"
              value={free.month ? `${monthsLeft}` : '0'}
              unit={monthsLeft === 1 ? 'mes' : 'meses'}
              badge={free.month ? `en ${free.month.year}` : 'Listo'}
              pct={free.month ? Math.max(4, 100 - (monthsLeft / 360) * 100) : 100}
              onPress={() => router.navigate('/accounts')}
              accessibilityLabel={free.month ? `Libre de deudas en ${monthsLeft} meses, ${monthLabel(free.month)}` : 'Ya estás libre de deudas'}
            />
            <ActivityTile
              icon="wallet"
              label="Disponible"
              value={fmt.hidden ? '••' : fmt.compact(budget.free)}
              badge={budget.income > 0 ? `${formatPercent((budget.free / budget.income) * 100)} del salario` : undefined}
              pct={budget.income > 0 ? (budget.free / budget.income) * 100 : 0}
              onPress={() => router.navigate('/analysis')}
              accessibilityLabel={`Disponible: ${fmt.compact(budget.free)} este mes. Ver análisis`}
            />
            <ActivityTile
              icon="cafe"
              label="Gastos hormiga"
              value={fmt.hidden ? '••' : fmt.compact(small.monthly)}
              unit="al mes"
              badge={`${small.all.length} pagos`}
              pct={budget.income > 0 ? (small.monthly / budget.income) * 100 : 0}
              onPress={() => show({ title: 'Suscripciones y gastos hormiga', subtitle: `Al año suman ${fmt.compact(small.yearly)}.`, rows: small.all, groupBy: 'category', groups: ['category', 'account', 'priority'] })}
              accessibilityLabel={`Gastos hormiga: ${fmt.compact(small.monthly)} al mes`}
            />
          </ActivityStrip>
        </View>
      </Reveal>

      {/* 2. Entra contra sale, y lo que te queda. */}
      <Reveal index={0}>
        <Tap
          onPress={() =>
            show({
              title: 'A dónde va lo que entra',
              subtitle: `De ${fmt.compact(budget.income)} de salario, esto es lo que sale este mes. Lo que sobra es tu disponible.`,
              rows: outgoing,
              groupBy: 'kind',
              groups: ['kind', 'account', 'category', 'priority'],
            })
          }
          accessibilityLabel={`Este mes entra ${fmt.compact(budget.income)} y sale ${fmt.compact(budget.income - budget.free)}. Te queda ${fmt.compact(budget.free)}. Ver a dónde va`}
          scale={0.98}>
          <Glass style={{ gap: space.md }}>
            {/* Como la barra de almacenamiento de Ajustes: lo que te queda arriba, grande; debajo una
                sola barra con lo que sale y lo que queda, y la leyenda con entra y sale. */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <AppText variant="small" tone="muted">
                Liquidez este mes
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={colors.subtle} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
              <AppText tabular numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 38, lineHeight: 44, letterSpacing: -1, color: budget.free >= 0 ? colors.text : colors.expense }}>
                {fmt.money(Math.abs(budget.free))}
              </AppText>
              {budget.income > 0 && budget.free > 0 ? (
                <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.14)', justifyContent: 'center' }}>
                  <AppText style={{ fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16, color: '#FFFFFF' }}>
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
                      { label: 'Entra', value: budget.income, color: colors.income },
                      { label: 'Sale', value: spent, color: colors.expense },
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
            onPress={() => show({ title: 'Lo que falta pagar', subtitle: 'Pagos con fecha de aquí a fin de mes.', rows: pending })}
            accessibilityLabel={`Por pagar: ${pending.length} cargos. Ver detalle`}
            scale={0.98}>
            <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Ionicons name="time-outline" size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <AppText variant="label">Por pagar</AppText>
                <AppText variant="caption" tone="muted">
                  {`${pending.length} ${pending.length === 1 ? 'cargo' : 'cargos'} este mes`}
                </AppText>
              </View>
              <AppText variant="label" tabular>
                {fmt.compact(sum(pending))}
              </AppText>
              <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
            </Panel>
          </Tap>
        ) : (
          <View accessible accessibilityLabel="Todo pagado este mes">
            <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.incomeSoft, borderRadius: radius.card }}>
              <Ionicons name="checkmark-done-circle" size={24} color={colors.income} />
              <View style={{ flex: 1 }}>
                <AppText variant="label" style={{ color: colors.income }}>
                  Todo pagado
                </AppText>
                <AppText variant="caption" tone="muted">
                  No te queda nada este mes
                </AppText>
              </View>
            </Panel>
          </View>
        )}
      </Reveal>
    </>
  );
}

/** Enlace "Ver más" de los títulos de sección, en blanco sobre el fondo (como la referencia). */
function SeeMore({ label = 'Ver más', onPress }: { label?: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} scale={0.95} hitSlop={10}>
      <AppText variant="small" style={{ color: 'rgba(255,255,255,0.9)' }}>
        {label}
      </AppText>
    </Tap>
  );
}

/**
 * El consejo del día no es una tarjeta: es una frase, entre comillas, dicha por el asesor.
 * El detalle y el resto viven en Orka IA.
 */
function AdviceLine({ insight, text }: { insight?: Insight; text?: string }) {
  const line = insight?.advice ?? text ?? '';
  const go = insight ? () => router.navigate(insight.action ? insight.action.href : '/assistant') : () => router.navigate('/assistant');
  return (
    <Tap onPress={go} accessibilityLabel={line} scale={0.99}>
      <AppText style={{ fontFamily: fontFamily.light, fontSize: 20, lineHeight: 28, letterSpacing: -0.3, color: '#FFFFFF' }}>{`“${line}”`}</AppText>
    </Tap>
  );
}
