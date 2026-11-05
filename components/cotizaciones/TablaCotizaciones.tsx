"use client";

import { Tabla, TablaCelda, TablaEncabezadoCelda, TablaFila } from "@/components/ui/Tabla";
import { BotonAccionFila } from "@/components/ui/BotonAccionFila";
import { Insignia } from "@/components/ui/Insignia";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { ErrorApi } from "@/lib/http/cliente";
import { useMapaProveedores } from "@/lib/proveedores/hooks";
import { useDescargarCotizacion } from "@/lib/cotizaciones/hooks";
import {
  ETIQUETAS_ESTADO_COTIZACION,
  TONO_ESTADO_COTIZACION,
  formatearMonto,
} from "@/lib/cotizaciones/presentacion";
import type { Cotizacion } from "@/lib/cotizaciones/tipos";

function BotonDescargarPdf({ cotizacion }: { cotizacion: Cotizacion }) {
  const descargar = useDescargarCotizacion();

  if (!cotizacion.archivoPdfRuta) return <span className="text-gray-400">—</span>;

  return (
    <div className="flex flex-col items-start gap-1">
      <BotonAccionFila
        onClick={() =>
          descargar.mutate({ id: cotizacion.id, nombreSugerido: `cotizacion-${cotizacion.id}.pdf` })
        }
        disabled={descargar.isPending}
      >
        Descargar PDF
      </BotonAccionFila>
      {descargar.error ? (
        <p className="text-xs text-seg-rojo">
          {descargar.error instanceof ErrorApi ? descargar.error.message : "No se pudo descargar"}
        </p>
      ) : null}
    </div>
  );
}

export function TablaCotizaciones({
  cotizaciones,
}: {
  cotizaciones: Cotizacion[];
}) {
  const mapaProveedores = useMapaProveedores();

  if (cotizaciones.length === 0) {
    return <EstadoVacio titulo="Todavía no hay cotizaciones cargadas" />;
  }

  return (
    <Tabla>
      <thead>
        <TablaFila>
          <TablaEncabezadoCelda>Proveedor</TablaEncabezadoCelda>
          <TablaEncabezadoCelda>Monto</TablaEncabezadoCelda>
          <TablaEncabezadoCelda>Estado</TablaEncabezadoCelda>
          <TablaEncabezadoCelda>PDF</TablaEncabezadoCelda>
        </TablaFila>
      </thead>
      <tbody>
        {cotizaciones.map((cotizacion) => (
          <TablaFila key={cotizacion.id}>
            <TablaCelda className="font-semibold text-gray-900">
              {mapaProveedores.get(cotizacion.proveedorId)?.nombre ?? "—"}
            </TablaCelda>
            <TablaCelda>{formatearMonto(cotizacion.montoTotal, cotizacion.moneda)}</TablaCelda>
            <TablaCelda>
              <Insignia tono={TONO_ESTADO_COTIZACION[cotizacion.estado]}>
                {ETIQUETAS_ESTADO_COTIZACION[cotizacion.estado]}
              </Insignia>
            </TablaCelda>
            <TablaCelda>
              <BotonDescargarPdf cotizacion={cotizacion} />
            </TablaCelda>
          </TablaFila>
        ))}
      </tbody>
    </Tabla>
  );
}
