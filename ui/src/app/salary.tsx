import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { api } from '@/api/client';
import { useSalaryProfile } from '@/api/hooks';
import type { SalaryInputs, SalaryResult } from '@/api/types';
import { invalidateAll } from '@/api/useQuery';
import { formatMoney } from '@/lib/format';
import { useAppTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { Divider, KeyValue } from '@/ui/Data';
import { NumberField } from '@/ui/NumberField';
import { useI18n } from '@/i18n';
import { Screen } from '@/ui/Screen';
import { ErrorState, Loading } from '@/ui/StateView';
import { Glass } from '@/kit/Surfaces';
import { AppText } from '@/ui/Text';

const PROFILE_KEYS: (keyof SalaryInputs)[] = [
  'annualBaseSalary',
  'extraAmount',
  'overtime',
  'bonus',
  'aguinaldoMonthsWorked',
  'cajaRate',
  'firstFortnightRate',
  'taxCredit',
  'firstFortnightPayDay',
  'secondFortnightPayDay',
];

function pickInputs(source: SalaryInputs): SalaryInputs {
  const out: Record<string, number> = {};
  for (const key of PROFILE_KEYS) {
    const value = source[key];
    if (typeof value === 'number') out[key] = value;
  }
  return out as SalaryInputs;
}

export default function Salary() {
  const { t } = useI18n();
  const profile = useSalaryProfile();
  if (profile.loading) return <Screen back title={t('salary.title')}><Loading /></Screen>;
  if (!profile.data) return <Screen back title={t('salary.title')}><ErrorState error={profile.error} onRetry={profile.refetch} /></Screen>;
  return <SalaryEditor initial={pickInputs(profile.data)} />;
}

function SalaryEditor({ initial }: { initial: SalaryInputs }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [inputs, setInputs] = useState<SalaryInputs>(initial);
  const [saved, setSaved] = useState<SalaryInputs>(initial);
  const [result, setResult] = useState<SalaryResult | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      api
        .calculateSalary(inputs)
        .then((res) => {
          setResult(res);
          setCalcError(null);
        })
        .catch((err: Error) => setCalcError(err.message));
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [inputs]);

  const dirty = JSON.stringify(inputs) !== JSON.stringify(saved);
  const set = (key: keyof SalaryInputs) => (value: number) => {
    setNotice(null);
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.saveSalaryProfile(inputs);
      setSaved(inputs);
      invalidateAll();
      setNotice('Guardado. Tus ingresos ya usan este salario.');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const rent = result ? result.rent1 + result.rent2 + result.rent3 + result.rent4 : 0;

  return (
    <Screen back title={t('salary.title')} subtitle={t('salary.subtitle')}>
      <Glass>
        <AppText variant="small" tone="muted">
          Neto al mes
        </AppText>
        {result ? (
          <AppText variant="hero" tabular>
            {formatMoney(result.netMonthly)}
          </AppText>
        ) : (
          <ActivityIndicator color="#FFFFFF" style={{ alignSelf: 'flex-start', marginVertical: 12 }} />
        )}
        {result && (
          <View style={{ flexDirection: 'row', gap: space.lg }}>
            {[
              { label: `Quincena día ${inputs.firstFortnightPayDay ?? 15}`, value: result.firstFortnight },
              { label: `Quincena día ${inputs.secondFortnightPayDay ?? 30}`, value: result.secondFortnight },
            ].map((q) => (
              <View key={q.label} style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" tone="muted">
                  {q.label}
                </AppText>
                <AppText variant="label" tabular>
                  {formatMoney(q.value)}
                </AppText>
              </View>
            ))}
          </View>
        )}
      </Glass>
      {calcError && <AppText variant="small" tone="expense">{calcError}</AppText>}

      {result && (
        <Card>
          <KeyValue label="Salario base mensual" value={formatMoney(result.monthlyBase)} />
          <KeyValue label="Bruto con extras" value={formatMoney(result.grossTotal)} strong />
          <Divider />
          <KeyValue label={`CCSS (${((inputs.cajaRate ?? 0) * 100).toFixed(2).replace('.', ',')}%)`} value={`−${formatMoney(result.caja)}`} tone="expense" />
          <KeyValue label="Impuesto de renta" value={`−${formatMoney(rent)}`} tone="expense" />
          {result.taxCredit > 0 && <KeyValue label="Crédito fiscal" value={`+${formatMoney(result.taxCredit)}`} tone="income" />}
          <KeyValue label="Total de rebajas" value={`−${formatMoney(result.totalDeductions)}`} strong />
          <Divider />
          <KeyValue label="Aguinaldo (diciembre)" value={formatMoney(result.aguinaldo)} strong tone="income" />
          {result.aguinaldoDetail?.periodLabel && (
            <AppText variant="caption" tone="subtle" style={{ marginTop: 2 }}>
              Periodo {result.aguinaldoDetail.periodLabel} · {result.aguinaldoDetail.law}
            </AppText>
          )}
        </Card>
      )}

      <Pressable
        onPress={() => setEditing((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: editing }}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 0.5, borderColor: colors.hairline, borderRadius: radius.card, padding: space.lg }}>
        <AppText variant="label">Editar datos del salario</AppText>
        <Ionicons name={editing ? 'chevron-up' : 'chevron-down'} size={18} color={colors.subtle} />
      </Pressable>
      {editing && (
      <Card style={{ gap: space.lg }}>
        <NumberField kind="money" label="Salario base anual" value={inputs.annualBaseSalary} onChange={set('annualBaseSalary')} />
        <NumberField kind="money" label="Monto extra mensual" value={inputs.extraAmount ?? 0} onChange={set('extraAmount')} />
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <NumberField kind="money" label="Horas extra" value={inputs.overtime ?? 0} onChange={set('overtime')} />
          </View>
          <View style={{ flex: 1 }}>
            <NumberField kind="money" label="Bono" value={inputs.bonus ?? 0} onChange={set('bonus')} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <NumberField kind="day" label="Pago 1ra quincena (día)" value={inputs.firstFortnightPayDay ?? 15} onChange={set('firstFortnightPayDay')} />
          </View>
          <View style={{ flex: 1 }}>
            <NumberField kind="day" label="Pago 2da quincena (día)" value={inputs.secondFortnightPayDay ?? 30} onChange={set('secondFortnightPayDay')} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <NumberField kind="percent" label="CCSS" value={inputs.cajaRate ?? 0} onChange={set('cajaRate')} />
          </View>
          <View style={{ flex: 1 }}>
            <NumberField kind="percent" label="Peso 1ra quincena" value={inputs.firstFortnightRate ?? 0.5} onChange={set('firstFortnightRate')} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <NumberField kind="money" label="Crédito fiscal" value={inputs.taxCredit ?? 0} onChange={set('taxCredit')} />
          </View>
          <View style={{ flex: 1 }}>
            <NumberField kind="count" label="Meses para aguinaldo" value={inputs.aguinaldoMonthsWorked ?? 12} onChange={set('aguinaldoMonthsWorked')} />
          </View>
        </View>
      </Card>
      )}

      {notice && (
        <AppText variant="small" tone={notice.startsWith('Guardado') ? 'income' : 'expense'} accessibilityLiveRegion="polite">
          {notice}
        </AppText>
      )}
      {/* El botón aparece solo cuando hay cambios (nada de botones apagados). */}
      {dirty || saving ? (
      <Pressable
        onPress={save}
        disabled={saving}
        accessibilityRole="button"
        accessibilityState={{ disabled: saving }}
        style={({ pressed }) => ({
          height: 52,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: dirty ? colors.primary : colors.surfaceAlt,
          opacity: pressed ? 0.85 : 1,
        })}>
        {saving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <AppText variant="label" style={{ color: dirty ? colors.onPrimary : colors.subtle }}>
            Guardar cambios
          </AppText>
        )}
      </Pressable>
      ) : null}
    </Screen>
  );
}
