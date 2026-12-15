"use client";

import type { ReactNode } from "react";
import { useConteoOrdenesCompra } from "@/lib/ordenes-compra/hooks";
import type { FiltrosOrdenCompra } from "@/lib/ordenes-compra/tipos";
import { TarjetaConteo } from "@/components/dashboard/TarjetaConteo";

type FiltrosConteo = Omit<FiltrosOrdenCompra, "pagina" | "porPagina">;

// Cuenta ÓRDENES DE COMPRA (/ordenes-compra). Para órdenes de pago, TarjetaConteoOP.
export function TarjetaConteoOC({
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
  const a = useConteoOrdenesCompra(filtrosA);
  const b = useConteoOrdenesCompra(filtrosB ?? {}, { enabled: Boolean(filtrosB) });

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
