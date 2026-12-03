export type Currency = 'CRC' | 'USD';
export type Priority = 'must' | 'need' | 'want';
export type MovementKind = 'expense' | 'income' | 'loan';

export type Movement = {
  id?: string;
  idCuenta?: string;
  cuenta: string;
  tipo_moneda: Currency;
  monto: number;
  monto_crc?: number;
  categoria: string;
  fecha_emision?: string;
  fecha_pago: string;
  fecha_limite?: string;
  label?: string;
  propiedad?: string;
  nota?: string;
  es_recurrente?: boolean;
  frecuencia_recurrencia?: string;
  intervalo_recurrencia?: number;
  cuotas_totales?: number;
  fecha_inicio?: string;
  activo?: boolean;
  prioridad?: Priority;
  /** Pagado (true) o pendiente (false) a mano, por día del cobro `YYYY-MM-DD` (`fecha_emision` o `fecha_pago`). Sin marca, manda la fecha. */
  pagos?: Record<string, boolean>;
  _originalIndex?: number;
  _recurrenceInstance?: boolean;
};

export type Loan = Movement & {
  origen?: string;
  auto_pago?: boolean;
  porcentaje_interes_anual?: number;
  fecha_inicio?: string;
  fecha_fin?: string;
  monto_credito?: number;
  cuotas_totales?: number;
  cuota_numero?: number;
  saldo_pendiente?: number;
  interes_cuota?: number;
  /** Pagado antes de tiempo (backend: `fecha_cancelacion` ya pasó). */
  cancelado?: boolean;
  fecha_cancelacion?: string;
};

export type Fx = {
  compra: number;
  venta: number;
  mid: number;
  fecha: string;
  source: string;
};

export type Breakdown = { income: number; expense: number; loan: number };

export type Property = { id: string; nombre: string; uso?: string };

export type PeriodResponse = {
  filter: { granularity: string; year: number; month: number };
  fx: Fx | null;
  counts: { expenses: number; income: number; loans: number };
  balanceCombinedCrc: { total: number; breakdown: Breakdown; currency: 'CRC' };
  balanceByCurrency: Record<Currency, { total: number; breakdown: Breakdown }>;
  expenses: Movement[];
  income: Movement[];
  loans: Loan[];
  propiedades: Property[];
  /** Gastos que se repiten, aunque este mes no se cobren. */
  recurringExpenses?: Movement[];
};

export type SalaryInputs = {
  annualBaseSalary: number;
  extraAmount?: number;
  overtime?: number;
  bonus?: number;
  aguinaldoMonthsWorked?: number;
  cajaRate?: number;
  firstFortnightRate?: number;
  taxCredit?: number;
  firstFortnightPayDay?: number;
  secondFortnightPayDay?: number;
};

export type SalaryResult = {
  monthlyBase: number;
  grossTotal: number;
  caja: number;
  rent1: number;
  rent2: number;
  rent3: number;
  rent4: number;
  totalDeductions: number;
  taxCredit: number;
  netMonthly: number;
  firstFortnight: number;
  secondFortnight: number;
  aguinaldo: number;
  aguinaldoDetail?: {
    periodLabel?: string;
    paymentDeadlineLabel?: string;
    law?: string;
  };
};

export type Account = {
  id?: string;
  nombre: string;
  tipo: 'credito' | 'debito' | 'efectivo' | string;
  fecha_corte: number | null;
  fecha_pago: number | null;
  fecha_limite: number | null;
  monedas: Currency[];
  activo?: boolean;
  /** Plástico: red y últimos 4 dígitos, para reconocerla como en la app del banco. */
  tarjeta?: { red: string; ultimos4: string };
  /**
   * Saldo real de la tarjeta según el banco, a una fecha. Ya incluye los cobros automáticos
   * de gastos y cuotas de financiamientos de ese corte.
   */
  saldo_actual?: { CRC: number; USD: number; fecha: string };
};

export type ChatTurn = { role: 'user' | 'model'; text: string };
