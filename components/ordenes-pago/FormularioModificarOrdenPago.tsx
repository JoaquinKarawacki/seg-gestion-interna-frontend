"use client";

import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { useProveedores } from "@/lib/proveedores/hooks";
import { formatearMonto } from "@/lib/cotizaciones/presentacion";
import { calcularMontoConIva } from "@/lib/iva";
import { useModificarOrdenPago } from "@/lib/ordenes-pago/hooks";
import { ETIQUETAS_FORMA_PAGO } from "@/lib/ordenes-pago/presentacion";
import type { FormaPago, OrdenPago } from "@/lib/ordenes-pago/tipos";
import { Campo } from "@/components/ui/Campo";
import { Select } from "@/components/ui/Select";
import { TextArea } from "@/components/ui/TextArea";
import { Boton } from "@/components/ui/Boton";
import { Cargando } from "@/components/ui/Cargando";
import { EstadoError } from "@/components/ui/EstadoError";

interface DatosFormulario {
  fecha: string;
  proveedorId: string;
  formaPago: FormaPago;
  concepto: string;
  pagaIva: boolean;
  observaciones: string;
}

export function FormularioModificarOrdenPago({ orden }: { orden: OrdenPago }) {
  const router = useRouter();
  const proveedores = useProveedores();
  const modificar = useModificarOrdenPago();

  // Si la OP cuelga de una cotización, el proveedor queda fijo (debe coincidir con
  // la cotización), igual que en la edición de borradores.
  const proveedorBloqueado = Boolean(orden.cotizacionId);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({
    defaultValues: {
      fecha: orden.fecha.slice(0, 10),
      proveedorId: orden.proveedorId,
      formaPago: orden.formaPago,
      concepto: orden.concepto,
      pagaIva: orden.pagaIva,
      observaciones: orden.observaciones ?? "",
    },
  });

  const pagaIva = useWatch({ control, name: "pagaIva" });
  const montoNumero = Number(orden.monto);
  const mostrarMontoConIva =
    pagaIva && Number.isFinite(montoNumero) && montoNumero > 0;

  async function alEnviar(datos: DatosFormulario) {
    await modificar.mutateAsync({
      id: orden.id,
      dto: {
        fecha: datos.fecha,
        proveedorId: proveedorBloqueado ? undefined : datos.proveedorId,
        formaPago: datos.formaPago,
        concepto: datos.concepto,
        pagaIva: datos.pagaIva,
        observaciones: datos.observaciones || undefined,
      },
    });
    router.push(`/ordenes-pago/${orden.id}`);
  }

  if (proveedores.isLoading) return <Cargando etiqueta="Cargando formulario..." />;
  if (proveedores.isError) return <EstadoError error={proveedores.error} />;

  return (
    <form onSubmit={handleSubmit(alEnviar)} className="flex flex-col gap-5">
      {modificar.error ? <EstadoError error={modificar.error} /> : null}

      <p className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-600">
        Al guardar, la orden vuelve a <strong>Pendiente</strong> y se reenvía al
        encargado del sector para una nueva aprobación. El monto no se edita acá.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Fecha"
          type="date"
          error={errors.fecha?.message}
          {...register("fecha", { required: "Requerido" })}
        />
        <Campo
          etiqueta="Monto (sin IVA)"
          value={formatearMonto(orden.monto, orden.moneda)}
          disabled
          readOnly
        />
      </div>

      <Select
        etiqueta="Proveedor"
        disabled={proveedorBloqueado}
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
              {formatearMonto(String(calcularMontoConIva(montoNumero)), orden.moneda)}
            </span>
          </div>
        ) : null}
      </div>

      <Select
        etiqueta="Forma de pago"
        error={errors.formaPago?.message}
        {...register("formaPago", { required: "Requerido" })}
      >
        {Object.entries(ETIQUETAS_FORMA_PAGO).map(([valor, etiqueta]) => (
          <option key={valor} value={valor}>
            {etiqueta}
          </option>
        ))}
      </Select>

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
          onClick={() => router.push(`/ordenes-pago/${orden.id}`)}
        >
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
