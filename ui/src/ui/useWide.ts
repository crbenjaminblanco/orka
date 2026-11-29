import { Platform, useWindowDimensions } from 'react-native';

import { layout } from '@/theme/tokens';

/**
 * Modo sitio: navegador de computadora (desde 1024 px). Ahí Orka se ve como sitio web.
 * En el teléfono, sea navegador o app, y en iPad nativo, sigue siendo la app.
 */
export function useSite() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= layout.siteFrom;
}
