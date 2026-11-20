import { useWindowDimensions } from 'react-native';

import { layout } from '@/theme/tokens';

/** Pantalla ancha (escritorio o tableta horizontal): hay espacio para dos columnas. */
export function useWide() {
  return useWindowDimensions().width >= layout.wideFrom;
}
