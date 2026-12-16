/*
|--------------------------------------------------------------------------
| Archivo: ResumenOrden.tsx
|--------------------------------------------------------------------------
| Función:
| Muestra el resumen de la orden agrupado por comensal.
| Permite duplicar, editar y cancelar productos.
| También muestra estados visuales y datos básicos de auditoría.
|--------------------------------------------------------------------------
| Módulo: Ordenes
| Sprint: 2.2.2
|--------------------------------------------------------------------------
| Dependencias:
| - React
|--------------------------------------------------------------------------
*/

import { useState } from 'react';
import type { Orden, ProductoOrden } from '../types/orden.types';

interface Props {
    orden: Orden | null;
    total: number;
    onSolicitarCuenta: () => void;
    onEnviarCocina: () => void;
    onCancelarProducto: (params: {
        comensalId: string;
        productoOrdenId: string;
        motivo: string;
    }) => void;
    onEditarProducto: (params: {
        comensalId: string;
        productoOrden: ProductoOrden;
    }) => void;
    onDuplicarProducto: (params: {
        comensalId: string;
        productoOrdenId: string;
    }) => void;
}

const estadoConfig = {
    ACTIVO: {
        label: 'Activo',
        className: 'bg-green-100 text-green-700',
    },
    ENVIADO_COCINA: {
        label: 'Enviado cocina',
        className: 'bg-blue-100 text-blue-700',
    },
    PREPARANDO: {
        label: 'Preparando',
        className: 'bg-amber-100 text-amber-700',
    },
    LISTO: {
        label: 'Listo',
        className: 'bg-emerald-100 text-emerald-700',
    },
    ENTREGADO: {
        label: 'Entregado',
        className: 'bg-slate-100 text-slate-700',
    },
    CANCELADO: {
        label: 'Cancelado',
        className: 'bg-red-100 text-red-700',
    },
};

const formatearFecha = (fecha?: string) => {
    if (!fecha) return '';

    return new Intl.DateTimeFormat('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(fecha));
};

export function ResumenOrden({
    orden,
    total,
    onSolicitarCuenta,
    onEnviarCocina,
    onCancelarProducto,
    onEditarProducto,
    onDuplicarProducto,
}: Props) {
    const [productoCancelar, setProductoCancelar] = useState<{
        comensalId: string;
        producto: ProductoOrden;
    } | null>(null);

    const [motivo, setMotivo] = useState('');
    const [errorMotivo, setErrorMotivo] = useState('');

    const confirmarCancelacion = () => {
        if (!productoCancelar) return;

        const motivoLimpio = motivo.trim();

        if (!motivoLimpio) {
            setErrorMotivo('El motivo de cancelación es obligatorio.');
            return;
        }

        onCancelarProducto({
            comensalId: productoCancelar.comensalId,
            productoOrdenId: productoCancelar.producto.id,
            motivo: motivoLimpio,
        });

        setProductoCancelar(null);
        setMotivo('');
        setErrorMotivo('');
    };

    const cerrarModalCancelacion = () => {
        setProductoCancelar(null);
        setMotivo('');
        setErrorMotivo('');
    };

    return (
        <>
            <div className="mt-4 rounded-2xl bg-white p-4 shadow">
                <div className="mb-4 max-h-56 overflow-y-auto pr-2">
                    {orden?.comensales.map((comensal) => (
                        <div key={comensal.id} className="mb-5 rounded-2xl border border-slate-200 p-4">
                            <div className="mb-3 flex items-center justify-between">
                                <div>
                                    <h4 className="text-lg font-bold text-slate-800">
                                        {comensal.nombre}
                                    </h4>
                                    <p className="text-sm text-slate-500">
                                        {comensal.productos.length} productos
                                    </p>
                                </div>

                                <div className="text-right">
                                    <p className="text-xs font-semibold uppercase text-slate-400">
                                        Subtotal
                                    </p>
                                    <p className="text-xl font-bold text-green-600">
                                        ${comensal.subtotal.toFixed(2)}
                                    </p>
                                </div>
                            </div>

                            {comensal.productos.length === 0 ? (
                                <div className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-400">
                                    Sin productos
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {comensal.productos.map((producto) => {
                                        const cancelado = producto.estado === 'CANCELADO';
                                        const config = estadoConfig[producto.estado];

                                        return (
                                            <div
                                                key={producto.id}
                                                className={`rounded-xl border p-3 text-sm ${cancelado
                                                        ? 'border-red-200 bg-red-50 text-red-700'
                                                        : 'border-slate-200 bg-slate-50 text-slate-700'
                                                    }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <p
                                                                className={`font-bold ${cancelado ? 'line-through' : ''
                                                                    }`}
                                                            >
                                                                {producto.cantidad} x {producto.nombre}
                                                            </p>

                                                            <span
                                                                className={`rounded-full px-2 py-1 text-[11px] font-bold ${config.className}`}
                                                            >
                                                                {config.label}
                                                            </span>
                                                        </div>

                                                        <p className="mt-1 text-xs opacity-70">
                                                            Precio base: ${producto.precioBase.toFixed(2)}
                                                        </p>
                                                    </div>

                                                    <p
                                                        className={`font-bold ${cancelado ? 'line-through' : ''
                                                            }`}
                                                    >
                                                        ${producto.subtotal.toFixed(2)}
                                                    </p>
                                                </div>

                                                {producto.modificadores.length > 0 && (
                                                    <div className="mt-3 rounded-lg bg-white/70 p-2">
                                                        <p className="mb-1 text-xs font-bold uppercase opacity-60">
                                                            Modificadores
                                                        </p>

                                                        <div className="space-y-1">
                                                            {producto.modificadores.map((modificador) => (
                                                                <div
                                                                    key={modificador.modificadorId}
                                                                    className="flex justify-between text-xs"
                                                                >
                                                                    <span>
                                                                        + {modificador.nombre}
                                                                        {modificador.cantidad > 1
                                                                            ? ` x${modificador.cantidad}`
                                                                            : ''}
                                                                    </span>

                                                                    <span>
                                                                        ${modificador.subtotal.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {producto.observaciones && (
                                                    <div className="mt-3 rounded-lg bg-white/70 p-2 text-xs italic">
                                                        Obs: {producto.observaciones}
                                                    </div>
                                                )}

                                                {producto.fechaModificacion && !cancelado && (
                                                    <p className="mt-2 text-[11px] text-slate-400">
                                                        Modificado: {formatearFecha(producto.fechaModificacion)}
                                                    </p>
                                                )}

                                                {cancelado && (
                                                    <div className="mt-3 rounded-lg bg-red-100 p-2 text-xs">
                                                        <p className="font-bold">Producto cancelado</p>
                                                        <p>Motivo: {producto.motivoCancelacion}</p>

                                                        {producto.fechaCancelacion && (
                                                            <p className="mt-1">
                                                                Fecha: {formatearFecha(producto.fechaCancelacion)}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {!cancelado && (
                                                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onDuplicarProducto({
                                                                    comensalId: comensal.id,
                                                                    productoOrdenId: producto.id,
                                                                })
                                                            }
                                                            className="rounded-lg bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-200"
                                                        >
                                                            Duplicar
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={producto.enviadoACocina}
                                                            title={producto.enviadoACocina ? 'Para cambiar la preparación, cancela el producto y agrega uno nuevo.' : undefined}
                                                            onClick={() =>
                                                                onEditarProducto({
                                                                    comensalId: comensal.id,
                                                                    productoOrden: producto,
                                                                })
                                                            }
                                                            className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300 disabled:opacity-40"
                                                        >
                                                            Editar
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setProductoCancelar({
                                                                    comensalId: comensal.id,
                                                                    producto,
                                                                })
                                                            }
                                                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                                                        >
                                                            Cancelar
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between border-t pt-4">
                    <div>
                        <p className="text-xs font-semibold uppercase text-slate-400">
                            Total orden
                        </p>
                        <h3 className="text-2xl font-bold text-slate-900">
                            ${total.toFixed(2)}
                        </h3>
                    </div>

                    <div className="flex gap-3">
                        <button type="button" onClick={onEnviarCocina} disabled={!orden?.comensales.some((c) => c.productos.some((p) => p.estado === 'ACTIVO' && !p.enviadoACocina && p.requiereComanda !== false))} className="min-h-11 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white disabled:opacity-50">
                            Enviar Cocina
                        </button>

                        <button type="button" onClick={onSolicitarCuenta} disabled={!orden || total <= 0} className="min-h-11 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white disabled:opacity-50">
                            Solicitar Cuenta
                        </button>
                    </div>
                </div>
            </div>

            {productoCancelar && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
                        <h2 className="text-2xl font-bold text-slate-900">
                            Cancelar producto
                        </h2>

                        <p className="mt-2 text-slate-500">
                            {productoCancelar.producto.nombre}
                        </p>

                        <div className="mt-5">
                            <label className="mb-2 block text-sm font-semibold text-slate-600">
                                Motivo de cancelación
                            </label>

                            <textarea
                                value={motivo}
                                onChange={(event) => {
                                    setMotivo(event.target.value);

                                    if (errorMotivo) {
                                        setErrorMotivo('');
                                    }
                                }}
                                className={`h-28 w-full resize-none rounded-xl border p-3 outline-none ${errorMotivo
                                        ? 'border-red-400 focus:border-red-500'
                                        : 'border-slate-200 focus:border-red-500'
                                    }`}
                                placeholder="Ej. Error de captura, cliente cambió de opinión..."
                            />

                            {errorMotivo && (
                                <p className="mt-2 text-sm font-medium text-red-600">
                                    {errorMotivo}
                                </p>
                            )}
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={cerrarModalCancelacion}
                                className="rounded-xl bg-slate-100 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-200"
                            >
                                Cerrar
                            </button>

                            <button
                                type="button"
                                onClick={confirmarCancelacion}
                                className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
                            >
                                Confirmar cancelación
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
