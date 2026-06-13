/*
|--------------------------------------------------------------------------
| Archivo: caja.store.ts
|--------------------------------------------------------------------------
| Función:
| Store global del módulo de Caja.
| Administra cuentas, pagos, propinas y reemplazos de cuentas.
|--------------------------------------------------------------------------
| Módulo: Caja
| Sprint: 2.5
|--------------------------------------------------------------------------
*/

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Orden } from '../../ordenes/types/orden.types';

import type {
    Cuenta,
    CrearCuentaParams,
    Propina,
    RegistrarPagoParams,
} from '../types/pago.types';

interface EstadoCobranzaOrden {
    totalCuentas: number;
    cuentasPagadas: number;
    cuentasPendientes: number;
}

interface CajaStore {
    cuentas: Cuenta[];

    crearCuenta: (params: CrearCuentaParams) => Cuenta;

    generarCuentaCompleta: (orden: Orden) => Cuenta;

    generarCuentasPorComensal: (orden: Orden) => Cuenta[];

    registrarPago: (params: RegistrarPagoParams) => void;

    obtenerCuentasPorOrden: (ordenId: string) => Cuenta[];

    obtenerEstadoCobranzaOrden: (
        ordenId: string
    ) => EstadoCobranzaOrden;

    calcularPropina: (
        subtotal: number,
        propina: Propina
    ) => Propina;

    tieneCuentasPagadas: (ordenId: string) => boolean;

    puedeCambiarTipoCuenta: (
        ordenId: string
    ) => boolean;

    cancelarCuentasPendientesPorOrden: (
        ordenId: string,
        motivo?: string
    ) => void;

    reemplazarCuentasPorCuentaCompleta: (
        orden: Orden,
        motivo?: string
    ) => Cuenta | null;
}

const crearId = () => {
    if (
        typeof crypto !== 'undefined' &&
        crypto.randomUUID
    ) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random()}`;
};

const propinaCero: Propina = {
    modo: 'MONTO',
    valorCapturado: 0,
    importeCalculado: 0,
};

const calcularTotalOrden = (orden: Orden) => {
    return orden.comensales.reduce(
        (total, comensal) =>
            total + comensal.subtotal,
        0
    );
};

export const useCajaStore = create<CajaStore>()(
    persist(
        (set, get) => ({
            cuentas: [],

            calcularPropina: (
                subtotal,
                propina
            ) => {
                if (
                    propina.modo === 'PORCENTAJE'
                ) {
                    return {
                        ...propina,
                        importeCalculado:
                            subtotal *
                            (propina.valorCapturado / 100),
                    };
                }

                return {
                    ...propina,
                    importeCalculado:
                        propina.valorCapturado,
                };
            },

            crearCuenta: ({
                ordenId,
                tipoCuenta,
                comensalesIds,
                subtotal,
            }) => {
                const existente =
                    get().cuentas.find(
                        (cuenta) =>
                            cuenta.ordenId === ordenId &&
                            cuenta.tipoCuenta ===
                            tipoCuenta &&
                            cuenta.estado !==
                            'CANCELADA' &&
                            cuenta.estado !==
                            'REEMPLAZADA' &&
                            cuenta.comensalesIds.length ===
                            comensalesIds.length &&
                            cuenta.comensalesIds.every(
                                (id) =>
                                    comensalesIds.includes(id)
                            )
                    );

                if (existente) {
                    return existente;
                }

                const cuenta: Cuenta = {
                    id: crearId(),
                    ordenId,
                    tipoCuenta,
                    comensalesIds,
                    subtotal,
                    propina: propinaCero,
                    total: subtotal,
                    pagos: [],
                    estado: 'PENDIENTE',
                    fechaCreacion:
                        new Date().toISOString(),
                };

                set((state) => ({
                    cuentas: [
                        ...state.cuentas,
                        cuenta,
                    ],
                }));

                return cuenta;
            },

            generarCuentaCompleta: (
                orden
            ) => {
                return get().crearCuenta({
                    ordenId: orden.id,
                    tipoCuenta: 'COMPLETA',
                    comensalesIds:
                        orden.comensales.map(
                            (c) => c.id
                        ),
                    subtotal:
                        calcularTotalOrden(orden),
                });
            },

            generarCuentasPorComensal: (
                orden
            ) => {
                return orden.comensales.map(
                    (comensal) =>
                        get().crearCuenta({
                            ordenId: orden.id,
                            tipoCuenta: 'COMENSAL',
                            comensalesIds: [
                                comensal.id,
                            ],
                            subtotal:
                                comensal.subtotal,
                        })
                );
            },

            registrarPago: ({
                cuentaId,
                metodoPago,
                canalCobro,
                subtotal,
                propina,
                total,
                efectivoRecibido,
                referencia,
            }) => {
                const propinaCalculada =
                    get().calcularPropina(
                        subtotal,
                        propina
                    );

                set((state) => ({
                    cuentas: state.cuentas.map(
                        (cuenta) => {
                            if (
                                cuenta.id !== cuentaId
                            )
                                return cuenta;

                            const pago = {
                                id: crearId(),
                                metodoPago,
                                canalCobro,
                                subtotal,
                                propina:
                                    propinaCalculada.importeCalculado,
                                total,
                                efectivoRecibido,
                                cambio:
                                    efectivoRecibido &&
                                        efectivoRecibido >
                                        total
                                        ? efectivoRecibido -
                                        total
                                        : 0,
                                referencia,
                                fechaPago:
                                    new Date().toISOString(),
                                usuarioId:
                                    'SISTEMA',
                                usuarioNombre:
                                    'SISTEMA',
                            };

                            return {
                                ...cuenta,
                                propina:
                                    propinaCalculada,
                                total,
                                pagos: [
                                    ...cuenta.pagos,
                                    pago,
                                ],
                                estado:
                                    'PAGADA',
                                fechaPago:
                                    new Date().toISOString(),
                            };
                        }
                    ),
                }));
            },

            obtenerCuentasPorOrden: (
                ordenId
            ) => {
                return get().cuentas.filter(
                    (cuenta) =>
                        cuenta.ordenId ===
                        ordenId &&
                        cuenta.estado !==
                        'CANCELADA'
                );
            },

            obtenerEstadoCobranzaOrden:
                (ordenId) => {
                    const cuentas =
                        get().obtenerCuentasPorOrden(
                            ordenId
                        );

                    const totalCuentas =
                        cuentas.length;

                    const cuentasPagadas =
                        cuentas.filter(
                            (cuenta) =>
                                cuenta.estado ===
                                'PAGADA'
                        ).length;

                    return {
                        totalCuentas,
                        cuentasPagadas,
                        cuentasPendientes:
                            totalCuentas -
                            cuentasPagadas,
                    };
                },

            tieneCuentasPagadas: (
                ordenId
            ) => {
                return get().cuentas.some(
                    (cuenta) =>
                        cuenta.ordenId ===
                        ordenId &&
                        cuenta.estado ===
                        'PAGADA'
                );
            },

            puedeCambiarTipoCuenta: (
                ordenId
            ) => {
                return !get().tieneCuentasPagadas(
                    ordenId
                );
            },

            cancelarCuentasPendientesPorOrden:
                (
                    ordenId,
                    motivo = 'Cambio de tipo de cuenta'
                ) => {
                    set((state) => ({
                        cuentas:
                            state.cuentas.map(
                                (cuenta) => {
                                    if (
                                        cuenta.ordenId !==
                                        ordenId ||
                                        cuenta.estado ===
                                        'PAGADA'
                                    ) {
                                        return cuenta;
                                    }

                                    return {
                                        ...cuenta,
                                        estado:
                                            'REEMPLAZADA',
                                        motivoReemplazo:
                                            motivo,
                                        fechaReemplazo:
                                            new Date().toISOString(),
                                    };
                                }
                            ),
                    }));
                },

            reemplazarCuentasPorCuentaCompleta:
                (
                    orden,
                    motivo = 'Cambio a cuenta completa'
                ) => {
                    if (
                        !get().puedeCambiarTipoCuenta(
                            orden.id
                        )
                    ) {
                        return null;
                    }

                    const cuentasPrevias =
                        get().cuentas.filter(
                            (cuenta) =>
                                cuenta.ordenId ===
                                orden.id &&
                                cuenta.estado !==
                                'PAGADA'
                        );

                    const nuevaCuenta =
                        get().crearCuenta({
                            ordenId: orden.id,
                            tipoCuenta:
                                'COMPLETA',
                            comensalesIds:
                                orden.comensales.map(
                                    (c) => c.id
                                ),
                            subtotal:
                                calcularTotalOrden(
                                    orden
                                ),
                        });

                    set((state) => ({
                        cuentas:
                            state.cuentas.map(
                                (cuenta) => {
                                    const reemplazada =
                                        cuentasPrevias.some(
                                            (c) =>
                                                c.id ===
                                                cuenta.id
                                        );

                                    if (
                                        !reemplazada ||
                                        cuenta.id ===
                                        nuevaCuenta.id
                                    ) {
                                        return cuenta;
                                    }

                                    return {
                                        ...cuenta,
                                        estado:
                                            'REEMPLAZADA',
                                        motivoReemplazo:
                                            motivo,
                                        fechaReemplazo:
                                            new Date().toISOString(),
                                        reemplazadaPorCuentaId:
                                            nuevaCuenta.id,
                                    };
                                }
                            ),
                    }));

                    return nuevaCuenta;
                },
        }),
        {
            name: 'nexo-pos-caja',
        }
    )
);