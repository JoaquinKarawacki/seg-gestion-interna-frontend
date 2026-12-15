import type { ReactNode } from "react";

// Tarjeta de conteo del dashboard, solo presentación. El dato lo traen
// TarjetaConteoOC (órdenes de compra) y TarjetaConteoOP (órdenes de pago).
export function TarjetaConteo({
  etiqueta,
  icono,
  total,
  cargando,
  hayError,
}: {
  etiqueta: string;
  icono: ReactNode;
  total: number;
  cargando: boolean;
  hayError: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-seg-rojo/10 text-seg-rojo">
        {icono}
      </div>
      <div>
        {cargando ? (
          <p className="text-sm text-gray-400">Cargando...</p>
        ) : hayError ? (
          <p className="text-xs text-seg-rojo">No se pudo cargar</p>
        ) : (
          <p className="text-3xl font-bold text-gray-900">{total}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">{etiqueta}</p>
      </div>
    </div>
  );
}
