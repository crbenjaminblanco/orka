/**
 * Arma la vista estática para GitHub Pages.
 * No imprime montos ni lee .env: la clave de Gemini no entra en este proceso.
 * El resultado queda dentro del paquete de la app, no como un JSON suelto en el sitio.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { calculateSalaryWithAguinaldoDocs } from '../src/lib/salary.js';
import { getFinancePeriod } from '../src/services/financeComputeService.js';
import { getFinanceBundle, getSalaryProfile, getUserProfile } from '../src/services/financeService.js';

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(backendRoot, 'data');
const outFile = join(backendRoot, '../ui/src/api/snapshot.json');

function months() {
  const keys = new Set();
  for (const file of readdirSync(dataDir)) {
    if (!file.endsWith('.json')) continue;
    const text = readFileSync(join(dataDir, file), 'utf8');
    for (const match of text.matchAll(/\b(20\d{2})-(\d{2})-\d{2}/g)) {
      const month = Number(match[2]);
      if (month >= 1 && month <= 12) keys.add(`${match[1]}-${month}`);
    }
  }
  const now = new Date();
  for (let delta = -8; delta <= 1; delta += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() + delta, 1);
    keys.add(`${date.getFullYear()}-${date.getMonth() + 1}`);
  }
  return [...keys];
}

const periods = {};
for (const key of months()) {
  const [year, month] = key.split('-').map(Number);
  periods[key] = await getFinancePeriod({
    granularity: 'month',
    year: String(year),
    month: String(month),
    day: '1',
    week: '1',
    weekYear: String(year),
    quarter: String(Math.ceil(month / 3)),
    includeSalary: 'true',
  });
}

const salary = getSalaryProfile();
let salaryResult = null;
try {
  salaryResult = await calculateSalaryWithAguinaldoDocs(salary);
} catch {
  salaryResult = null;
}

writeFileSync(
  outFile,
  JSON.stringify({
    me: { nombre: getUserProfile().nombre ?? '' },
    accounts: getFinanceBundle().accounts,
    salary,
    salaryResult,
    periods,
  }),
);

console.log(`Vista estática lista (${Object.keys(periods).length} meses).`);
