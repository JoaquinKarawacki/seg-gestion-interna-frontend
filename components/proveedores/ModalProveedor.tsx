"use client";

import { useForm } from "react-hook-form";
import { Modal } from "@/components/ui/Modal";
import { Campo } from "@/components/ui/Campo";
import { Select } from "@/components/ui/Select";
import { Boton } from "@/components/ui/Boton";
import { EstadoError } from "@/components/ui/EstadoError";
import { useActualizarProveedor, useCrearProveedor } from "@/lib/proveedores/hooks";
import { ETIQUETAS_TIPO_CUENTA } from "@/lib/proveedores/presentacion";
import type { Proveedor, TipoCuentaBancaria } from "@/lib/proveedores/tipos";

interface DatosFormulario {
  nombre: string;
  rut: string;
  email: string;
  telefono: string;
  banco: string;
  tipoCuenta: TipoCuentaBancaria;
  numeroCuentaPesos: string;
  numeroCuentaDolares: string;
}

export function ModalProveedor({
  proveedor,
  onCerrar,
}: {
  proveedor: Proveedor | null;
  onCerrar: () => void;
}) {
  const crearProveedor = useCrearProveedor();
  const actualizarProveedor = useActualizarProveedor(proveedor?.id ?? "");
  const mutacion = proveedor ? actualizarProveedor : crearProveedor;

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({
    defaultValues: {
      nombre: proveedor?.nombre ?? "",
      rut: proveedor?.rut ?? "",
      email: proveedor?.email ?? "",
      telefono: proveedor?.telefono ?? "",
      banco: proveedor?.banco ?? "",
      tipoCuenta: proveedor?.tipoCuenta ?? "CAJA_AHORRO",
      numeroCuentaPesos: proveedor?.numeroCuentaPesos ?? "",
      numeroCuentaDolares: proveedor?.numeroCuentaDolares ?? "",
    },
  });

  // Al menos una cuenta (pesos o dólares). El error se muestra en el campo pesos.
  const alMenosUnaCuenta = () =>
    Boolean(
      getValues("numeroCuentaPesos")?.trim() ||
        getValues("numeroCuentaDolares")?.trim(),
    ) || "Indicá al menos un número de cuenta (pesos o dólares)";

  async function alEnviar(datos: DatosFormulario) {
    await mutacion.mutateAsync({
      nombre: datos.nombre,
      rut: datos.rut,
      email: datos.email || undefined,
      telefono: datos.telefono || undefined,
      banco: datos.banco,
      tipoCuenta: datos.tipoCuenta,
      numeroCuentaPesos: datos.numeroCuentaPesos || undefined,
      numeroCuentaDolares: datos.numeroCuentaDolares || undefined,
    });
    onCerrar();
  }

  return (
    <Modal titulo={proveedor ? "Editar proveedor" : "Nuevo proveedor"} abierto onCerrar={onCerrar}>
      <form onSubmit={handleSubmit(alEnviar)} className="flex flex-col gap-4">
        {mutacion.error ? <EstadoError error={mutacion.error} /> : null}
        <Campo etiqueta="Nombre" error={errors.nombre?.message} {...register("nombre", { required: "Requerido" })} />
        <Campo etiqueta="RUT" error={errors.rut?.message} {...register("rut", { required: "Requerido" })} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta="Email" type="email" error={errors.email?.message} {...register("email")} />
          <Campo etiqueta="Teléfono" error={errors.telefono?.message} {...register("telefono")} />
        </div>
        <Campo etiqueta="Banco" error={errors.banco?.message} {...register("banco", { required: "Requerido" })} />
        <Select etiqueta="Tipo de cuenta" error={errors.tipoCuenta?.message} {...register("tipoCuenta")}>
          {Object.entries(ETIQUETAS_TIPO_CUENTA).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="N° de cuenta en pesos (UYU)"
            error={errors.numeroCuentaPesos?.message}
            {...register("numeroCuentaPesos", { validate: alMenosUnaCuenta })}
          />
          <Campo
            etiqueta="N° de cuenta en dólares (USD)"
            {...register("numeroCuentaDolares")}
          />
        </div>
        <p className="-mt-2 text-xs text-gray-500">
          Completá al menos una de las dos cuentas. Si el proveedor opera en las dos
          monedas, cargá ambas.
        </p>
        <Boton type="submit" disabled={isSubmitting} className="self-start">
          {proveedor ? "Guardar cambios" : "Crear proveedor"}
        </Boton>
      </form>
    </Modal>
  );
}
