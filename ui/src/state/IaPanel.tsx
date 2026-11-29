import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { useSite } from '@/ui/useWide';

type IaPanelState = {
  /** La ventana de Orka IA está abierta (solo en el sitio). */
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
};

const Ctx = createContext<IaPanelState>({ open: false, setOpen: () => {}, toggle: () => {} });

/** Chat de Orka IA en el sitio: un botón flotante que abre una ventana sobre la página. En el teléfono no existe. */
export function IaPanelProvider({ children }: { children: ReactNode }) {
  const site = useSite();
  const [choice, setChoice] = useState(false);
  const open = site && choice;
  const setOpen = useCallback((next: boolean) => setChoice(next), []);
  const toggle = useCallback(() => setChoice((v) => !v), []);
  const value = useMemo(() => ({ open, setOpen, toggle }), [open, setOpen, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useIaPanel() {
  return useContext(Ctx);
}
