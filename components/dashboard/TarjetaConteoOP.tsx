"use client";

import type { ReactNode } from "react";
import { useConteoOrdenesPago } from "@/lib/ordenes-pago/hooks";
import type { FiltrosOrdenPago } from "@/lib/ordenes-pago/tipos";
import { TarjetaConteo } from "@/components/dashboard/TarjetaConteo";

type FiltrosConteo = Omit<FiltrosOrdenPago, "pagina" | "porPagina">;

// Cuenta ÓRDENES DE PAGO (/ordenes-pago). Para órdenes de compra, TarjetaConteoOC.
export function TarjetaConteoOP({
  etiqueta,
  icono,
  filtrosA,
  filtrosB,
}: {
  etiqueta: string;
  icono: ReactNode;
  filtrosA: FiltrosConteo;
  filtrosB?: FiltrosConteo;
}) {
  const a = useConteoOrdenesPago(filtrosA);
  const b = useConteoOrdenesPago(filtrosB ?? {}, { enabled: Boolean(filtrosB) });

  return (
    <TarjetaConteo
      etiqueta={etiqueta}
      icono={icono}
      total={(a.total ?? 0) + (filtrosB ? b.total ?? 0 : 0)}
      cargando={a.isLoading || (Boolean(filtrosB) && b.isLoading)}
      hayError={a.isError || (Boolean(filtrosB) && b.isError)}
    />
  );
}
