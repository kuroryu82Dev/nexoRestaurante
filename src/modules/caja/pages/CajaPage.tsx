/*
|--------------------------------------------------------------------------
| Archivo: CajaPage.tsx
|--------------------------------------------------------------------------
| Función:
| Pantalla principal de Caja.
| Permite:
| - Visualizar órdenes activas
| - Generar cuentas
| - Visualizar cuentas activas
| - Reemplazar cuentas
|--------------------------------------------------------------------------
| Módulo: Caja
| Sprint: 2.5.1
|--------------------------------------------------------------------------
*/

import { useMemo } from 'react';

import { useOrdenStore } from '../../ordenes/store/orden.store';
import { useCajaStore } from '../store/caja.store';

import { CuentaCard } from '../components/CuentaCard';

import type { Cuenta } from '../types/pago.types';
import type { Orden } from '../../ordenes/types/orden.types';

export function CajaPage() {
    const { ordenes } = useOrdenStore();

    const {
        generarCuentaCompleta,
        generarCuentasPorComensal,
        obtenerCuentasPorOrden,
        obtenerEstadoCobranzaOrden,
        puedeCambiarTipoCuenta,
        reemplazarCuentasPorCuentaCompleta,
    } = useCajaStore();

    const ordenesActivas = useMemo(() => {
        return ordenes.filter(
            (orden) =>
                orden.estado !== 'PAGADA' &&
                orden.estado !== 'CANCELADA'
        );
    }, [ordenes]);

    const obtenerCuentasActivas = (
        ordenId: string
    ) => {
        return obtenerCuentasPorOrden(
            ordenId
        ).filter(
            (cuenta) =>
                cuenta.estado !==
                'REEMPLAZADA' &&
                cuenta.estado !== 'CANCELADA'
        );
    };

    const generarCompleta = (
        orden: Orden
    ) => {
        generarCuentaCompleta(orden);
    };

    const generarPorComensal = (
        orden: Orden
    ) => {
        generarCuentasPorComensal(orden);
    };

    const reemplazarCuentas = (
        orden: Orden
    ) => {
        const confirmado = window.confirm(
            '¿Desea reemplazar las cuentas actuales por una cuenta completa?'
        );

        if (!confirmado) return;

        reemplazarCuentasPorCuentaCompleta(
            orden
        );
    };

    const cobrarCuenta = (
        cuenta: Cuenta
    ) => {
        console.log(
            'Cobrar cuenta',
            cuenta
        );

        // Próximo sprint:
        // Abrir PagoModal
    };

    const obtenerNombresComensales = (
        cuenta: Cuenta,
        orden: Orden
    ) => {
        return orden.comensales
            .filter((comensal) =>
                cuenta.comensalesIds.includes(
                    comensal.id
                )
            )
            .map(
                (comensal) =>
                    comensal.nombre
            );
    };

    return (
        <div className="p-6">
            <div className="mb-6">
                <h1 className="text-3xl font-bold">
                    Caja
                </h1>

                <p className="text-slate-500">
                    Administración de cuentas
                    y pagos
                </p>
            </div>

            <div className="space-y-5">
                {ordenesActivas.length === 0 && (
                    <div className="rounded-2xl bg-white p-10 text-center shadow">
                        <p className="text-slate-400">
                            No existen órdenes
                            activas.
                        </p>
                    </div>
                )}

                {ordenesActivas.map(
                    (orden) => {
                        const cuentas =
                            obtenerCuentasActivas(
                                orden.id
                            );

                        const tieneCuentas =
                            cuentas.length > 0;

                        const puedeCambiar =
                            puedeCambiarTipoCuenta(
                                orden.id
                            );

                        const estadoCobranza =
                            obtenerEstadoCobranzaOrden(
                                orden.id
                            );

                        const totalOrden =
                            orden.comensales.reduce(
                                (
                                    total,
                                    comensal
                                ) =>
                                    total +
                                    comensal.subtotal,
                                0
                            );

                        return (
                            <div
                                key={orden.id}
                                className="rounded-2xl bg-white p-5 shadow"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <h2 className="text-2xl font-bold">
                                            {orden.tipo ===
                                                'PARA_LLEVAR'
                                                ? orden.folio
                                                : orden.mesaId}
                                        </h2>

                                        <p className="text-slate-500">
                                            {
                                                orden
                                                    .comensales
                                                    .length
                                            }{' '}
                                            comensales
                                        </p>

                                        {estadoCobranza.totalCuentas >
                                            0 && (
                                                <div className="mt-2">
                                                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                                        {
                                                            estadoCobranza.cuentasPendientes
                                                        }
                                                        /
                                                        {
                                                            estadoCobranza.totalCuentas
                                                        }{' '}
                                                        cuentas
                                                        pendientes
                                                    </span>
                                                </div>
                                            )}
                                    </div>

                                    <div className="text-right">
                                        <p className="text-sm text-slate-500">
                                            Total Orden
                                        </p>

                                        <p className="text-3xl font-bold text-green-600">
                                            $
                                            {totalOrden.toFixed(
                                                2
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-5 border-t pt-4">
                                    {!tieneCuentas && (
                                        <>
                                            <h3 className="mb-4 font-semibold">
                                                Generar cuentas
                                            </h3>

                                            <div className="flex flex-wrap gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        generarCompleta(
                                                            orden
                                                        )
                                                    }
                                                    className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                                                >
                                                    Cuenta
                                                    completa
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        generarPorComensal(
                                                            orden
                                                        )
                                                    }
                                                    className="rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
                                                >
                                                    Por
                                                    comensal
                                                </button>
                                            </div>
                                        </>
                                    )}

                                    {tieneCuentas && (
                                        <>
                                            <div className="mb-4 flex items-center justify-between">
                                                <h3 className="font-semibold">
                                                    Cuentas
                                                    activas
                                                </h3>

                                                {puedeCambiar && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            reemplazarCuentas(
                                                                orden
                                                            )
                                                        }
                                                        className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
                                                    >
                                                        Reemplazar
                                                        cuentas
                                                    </button>
                                                )}
                                            </div>

                                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                                {cuentas.map(
                                                    (
                                                        cuenta
                                                    ) => (
                                                        <CuentaCard
                                                            key={
                                                                cuenta.id
                                                            }
                                                            cuenta={
                                                                cuenta
                                                            }
                                                            nombresComensales={obtenerNombresComensales(
                                                                cuenta,
                                                                orden
                                                            )}
                                                            onCobrar={
                                                                cobrarCuenta
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    }
                )}
            </div>
        </div>
    );
}