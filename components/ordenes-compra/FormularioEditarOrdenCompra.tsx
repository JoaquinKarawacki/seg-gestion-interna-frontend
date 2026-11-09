"use client";

import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { useProveedores } from "@/lib/proveedores/hooks";
import { formatearMonto, MONEDAS } from "@/lib/cotizaciones/presentacion";
import { calcularMontoConIva } from "@/lib/iva";
import { useModificarOrdenCompra } from "@/lib/ordenes-compra/hooks";
import { ETIQUETAS_TIPO_OC } from "@/lib/ordenes-compra/presentacion";
import type { OrdenCompra, TipoOrdenCompra } from "@/lib/ordenes-compra/tipos";
import type { Moneda } from "@/lib/cotizaciones/tipos";
import { Campo } from "@/components/ui/Campo";
import { Select } from "@/components/ui/Select";
import { TextArea } from "@/components/ui/TextArea";
import { Boton } from "@/components/ui/Boton";
import { Cargando } from "@/components/ui/Cargando";
import { EstadoError } from "@/components/ui/EstadoError";

interface DatosFormulario {
  tipo: TipoOrdenCompra;
  proveedorId: string;
  moneda: Moneda;
  monto: string;
  concepto: string;
  pagaIva: boolean;
  observaciones: string;
}

export function FormularioEditarOrdenCompra({ orden }: { orden: OrdenCompra }) {
  const router = useRouter();
  const proveedores = useProveedores();
  const modificar = useModificarOrdenCompra();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({
    defaultValues: {
      tipo: orden.tipo,
      proveedorId: orden.proveedorId,
      moneda: orden.moneda,
      monto: orden.monto,
      concepto: orden.concepto,
      pagaIva: orden.pagaIva,
      observaciones: orden.observaciones ?? "",
    },
  });

  const pagaIva = useWatch({ control, name: "pagaIva" });
  const monto = useWatch({ control, name: "monto" });
  const moneda = useWatch({ control, name: "moneda" });
  const montoNumero = Number(monto);
  const mostrarMontoConIva =
    pagaIva && Number.isFinite(montoNumero) && montoNumero > 0;

  async function alEnviar(datos: DatosFormulario) {
    await modificar.mutateAsync({
      id: orden.id,
      dto: {
        tipo: datos.tipo,
        proveedorId: datos.proveedorId,
        moneda: datos.moneda,
        monto: Number(datos.monto),
        concepto: datos.concepto,
        pagaIva: datos.pagaIva,
        // `ivaIncluido` no se edita en este formulario: se preserva el valor actual.
        ivaIncluido: orden.ivaIncluido,
        observaciones: datos.observaciones || undefined,
      },
    });
    router.push(`/ordenes-compra/${orden.id}`);
  }

  if (proveedores.isLoading) return <Cargando etiqueta="Cargando formulario..." />;
  if (proveedores.isError) return <EstadoError error={proveedores.error} />;

  return (
    <form onSubmit={handleSubmit(alEnviar)} className="flex flex-col gap-5">
      {modificar.error ? <EstadoError error={modificar.error} /> : null}

      <p className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-600">
        Al guardar, la orden vuelve a <strong>Pendiente</strong> y se reenvía al
        encargado del sector para una nueva aprobación.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          etiqueta="Proveedor"
          error={errors.proveedorId?.message}
          {...register("proveedorId", { required: "Requerido" })}
        >
          <option value="">— Seleccionar —</option>
          {proveedores.data?.map((proveedor) => (
            <option key={proveedor.id} value={proveedor.id}>
              {proveedor.nombre}
            </option>
          ))}
        </Select>
        <Select etiqueta="Tipo" {...register("tipo")}>
          {Object.entries(ETIQUETAS_TIPO_OC).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Select etiqueta="Moneda" {...register("moneda")}>
          {MONEDAS.map((valor) => (
            <option key={valor} value={valor}>
              {valor}
            </option>
          ))}
        </Select>
        <div className="sm:col-span-2">
          <Campo
            etiqueta="Monto (sin IVA)"
            type="number"
            step="0.01"
            error={errors.monto?.message}
            {...register("monto", {
              required: "Requerido",
              min: { value: 0.01, message: "Debe ser mayor a cero" },
            })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-seg-rojo"
            {...register("pagaIva")}
          />
          ¿Paga IVA?
        </label>
        {mostrarMontoConIva ? (
          <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-4 py-3 text-sm">
            <span className="text-gray-500">Monto con IVA (22%)</span>
            <span className="font-medium text-gray-800">
              {formatearMonto(String(calcularMontoConIva(montoNumero)), moneda)}
            </span>
          </div>
        ) : null}
      </div>

      <TextArea
        etiqueta="Concepto"
        error={errors.concepto?.message}
        {...register("concepto", { required: "Requerido" })}
      />

      <TextArea
        etiqueta="Observaciones (opcional)"
        {...register("observaciones")}
      />

      <div className="flex gap-2 self-start">
        <Boton type="submit" disabled={isSubmitting}>
          Guardar y reenviar a aprobación
        </Boton>
        <Boton
          type="button"
          variante="outline"
          onClick={() => router.push(`/ordenes-compra/${orden.id}`)}
        >
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
