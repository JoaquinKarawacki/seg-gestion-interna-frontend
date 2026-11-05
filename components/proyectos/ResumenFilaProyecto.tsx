"use client";

import { TablaCelda } from "@/components/ui/Tabla";
import { useCotizacionesDeProyecto } from "@/lib/cotizaciones/hooks";
import { formatearMonto } from "@/lib/cotizaciones/presentacion";

export function ResumenFilaProyecto({ proyectoId }: { proyectoId: string }) {
  const cotizaciones = useCotizacionesDeProyecto(proyectoId);

  const activas = cotizaciones.data?.filter((cotizacion) => cotizacion.estado === "ACTIVA") ?? [];
  const monedas = new Set(activas.map((cotizacion) => cotizacion.moneda));

  let textoCotizaciones = "—";
  if (activas.length > 0) {
    const cantidad = `${activas.length} ${activas.length === 1 ? "activa" : "activas"}`;
    if (monedas.size === 1) {
      const moneda = activas[0].moneda;
      const total = activas.reduce((acc, cotizacion) => acc + Number(cotizacion.montoTotal), 0);
      textoCotizaciones = `${cantidad} · ${formatearMonto(String(total), moneda)}`;
    } else {
      textoCotizaciones = cantidad;
    }
  }

  return (
    <TablaCelda>
      {cotizaciones.data ? textoCotizaciones : <span className="text-gray-300">···</span>}
    </TablaCelda>
  );
}
