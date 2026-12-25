/*
|--------------------------------------------------------------------------
| Archivo: orden.store.ts
|--------------------------------------------------------------------------
| Función:
| Store global de órdenes usando Zustand.
| Administra múltiples órdenes abiertas, folios, consecutivos persistentes,
| cliente para pedidos para llevar/delivery, comensales, productos, edición,
| duplicado, cancelación y persistencia local.
|--------------------------------------------------------------------------
| Módulo: Ordenes
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - Zustand
| - Zustand Persist
|--------------------------------------------------------------------------
*/

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { consumirProductosOrden } from '../../inventario/services/consumoOrden';
import { useInventarioStore } from '../../inventario/store/inventario.store';
import { obtenerResponsable } from '../../administracion/store/admin.store';
import { useMesaStore } from '../../mesas/store/mesa.store';

import type {
    Comensal,
    ModificadorSeleccionado,
    Orden,
    OrdenEstado,
    OrdenTipo,
    ProductoCatalogo,
    ProductoOrden,
    ProductoOrdenEstado,
} from '../types/orden.types';

interface CrearOrdenParams {
    mesaId?: string;
    seccionId?: string;
    tipo: OrdenTipo;
    cantidadComensales: number;
    clienteNombre?: string;
    clienteTelefono?: string;
}

interface AgregarProductoParams {
    comensalId: string;
    producto: ProductoCatalogo;
    cantidad: number;
    modificadores: ModificadorSeleccionado[];
    observaciones: string;
}

interface ActualizarProductoParams {
    comensalId: string;
    productoOrdenId: string;
    cantidad: number;
    modificadores: ModificadorSeleccionado[];
    observaciones: string;
}

interface CancelarProductoParams {
    comensalId: string;
    productoOrdenId: string;
    motivo: string;
}

interface DuplicarProductoParams {
    comensalId: string;
    productoOrdenId: string;
}

interface ConsecutivosOrden {
    mesa: number;
    paraLlevar: number;
    delivery: number;
}

interface OrdenStore {
    ordenes: Orden[];
    ordenActivaId: string | null;
    comensalSeleccionadoId: string | null;
    consecutivos: ConsecutivosOrden;

    obtenerOrdenActiva: () => Orden | null;
    obtenerOrdenPorMesa: (mesaId: string) => Orden | null;
    obtenerOrdenesParaLlevarAbiertas: () => Orden[];

    crearOrden: (params: CrearOrdenParams) => Orden;
    activarOrden: (ordenId: string) => void;
    activarOrdenPorMesa: (mesaId: string) => Orden | null;

    seleccionarComensal: (comensalId: string) => void;

    agregarProducto: (params: AgregarProductoParams) => void;
    actualizarProducto: (params: ActualizarProductoParams) => void;
    cancelarProducto: (params: CancelarProductoParams) => void;
    duplicarProducto: (params: DuplicarProductoParams) => void;

    calcularTotalOrdenActiva: () => number;
    calcularTotalPorMesa: (mesaId: string) => number;
    calcularTotalPorOrdenId: (ordenId: string) => number;

    limpiarOrdenActiva: () => void;
    cambiarEstadoOrden: (ordenId: string, estado: OrdenEstado) => void;
    enviarACocina: (ordenId: string) => number;
    avanzarProductoCocina: (ordenId: string, productoId: string, estado: ProductoOrdenEstado) => void;
}

const crearId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random()}`;
};

const generarFolio = (tipo: OrdenTipo, consecutivo: number) => {
    const numero = consecutivo.toString().padStart(4, '0');

    switch (tipo) {
        case 'PARA_LLEVAR':
            return `PT-${numero}`;

        case 'DELIVERY':
            return `DL-${numero}`;

        default:
            return `MS-${numero}`;
    }
};

const obtenerSiguienteConsecutivo = (
    tipo: OrdenTipo,
    consecutivos: ConsecutivosOrden
) => {
    if (tipo === 'PARA_LLEVAR') {
        return consecutivos.paraLlevar + 1;
    }

    if (tipo === 'DELIVERY') {
        return consecutivos.delivery + 1;
    }

    return consecutivos.mesa + 1;
};

const actualizarConsecutivo = (
    tipo: OrdenTipo,
    consecutivos: ConsecutivosOrden,
    siguiente: number
): ConsecutivosOrden => {
    if (tipo === 'PARA_LLEVAR') {
        return {
            ...consecutivos,
            paraLlevar: siguiente,
        };
    }

    if (tipo === 'DELIVERY') {
        return {
            ...consecutivos,
            delivery: siguiente,
        };
    }

    return {
        ...consecutivos,
        mesa: siguiente,
    };
};

const calcularSubtotalProducto = (
    precioBase: number,
    cantidad: number,
    modificadores: ModificadorSeleccionado[]
) => {
    const totalExtrasUnitario = modificadores.reduce(
        (total, modificador) =>
            total + modificador.precioUnitario * modificador.cantidad,
        0
    );

    return (precioBase + totalExtrasUnitario) * cantidad;
};

const calcularSubtotalComensal = (productos: ProductoOrden[]) => {
    return productos
        .filter((producto) => producto.estado !== 'CANCELADO')
        .reduce((total, producto) => total + producto.subtotal, 0);
};

const calcularTotalOrden = (orden: Orden | null) => {
    if (!orden) return 0;

    return orden.comensales.reduce(
        (total, comensal) => total + comensal.subtotal,
        0
    );
};

const crearComensales = (cantidad: number, tipo: OrdenTipo): Comensal[] => {
    if (tipo === 'PARA_LLEVAR' || tipo === 'DELIVERY') {
        return [
            {
                id: crearId(),
                nombre: 'Cliente',
                orden: 1,
                subtotal: 0,
                productos: [],
            },
        ];
    }

    return Array.from({ length: cantidad }, (_, index) => ({
        id: crearId(),
        nombre: `Comensal ${index + 1}`,
        orden: index + 1,
        subtotal: 0,
        productos: [],
    }));
};

const esOrdenAbierta = (orden: Orden) => {
    return orden.estado !== 'PAGADA' && orden.estado !== 'CANCELADA';
};

export const useOrdenStore = create<OrdenStore>()(
    persist(
        (set, get) => ({
            ordenes: [],
            ordenActivaId: null,
            enviarACocina: (ordenId) => {
                const orden = get().ordenes.find((o) => o.id === ordenId);
                if (!orden || !['ABIERTA', 'ENVIADA_COCINA'].includes(orden.estado)) throw new Error('La orden no permite enviar productos.');
                const pendientes = orden.comensales.flatMap((c) => c.productos).filter((p) => p.estado === 'ACTIVO' && !p.enviadoACocina && p.requiereComanda !== false);
                if (!pendientes.length) throw new Error('No hay productos pendientes de enviar.');
                const fecha = new Date().toISOString();
                set((state) => ({ ordenes: state.ordenes.map((o) => o.id !== ordenId ? o : {
                    ...o, estado: 'ENVIADA_COCINA', comensales: o.comensales.map((c) => ({ ...c,
                        productos: c.productos.map((p) => p.estado === 'ACTIVO' && !p.enviadoACocina && p.requiereComanda !== false
                            ? { ...p, enviadoACocina: true, estado: 'ENVIADO_COCINA', fechaEnvioCocina: fecha, fechaEstadoCocina: fecha } : p),
                    })),
                }) }));
                return pendientes.length;
            },
            avanzarProductoCocina: (ordenId, productoId, estado) => {
                const orden = get().ordenes.find((o) => o.id === ordenId);
                const producto = orden?.comensales.flatMap((c) => c.productos).find((p) => p.id === productoId);
                const siguientes: Partial<Record<ProductoOrdenEstado, ProductoOrdenEstado>> = {
                    ENVIADO_COCINA: 'PREPARANDO', PREPARANDO: 'LISTO', LISTO: 'ENTREGADO',
                };
                if (!orden || orden.estado === 'CANCELADA' || !producto?.enviadoACocina || siguientes[producto.estado] !== estado) {
                    throw new Error('El producto cambió de estado. Revisa la comanda.');
                }
                if (estado === 'PREPARANDO') consumirProductosOrden([producto], orden.folio);
                set((state) => ({ ordenes: state.ordenes.map((o) => o.id !== ordenId ? o : { ...o,
                    comensales: o.comensales.map((c) => ({ ...c, productos: c.productos.map((p) => p.id === productoId
                        ? { ...p, estado, fechaEstadoCocina: new Date().toISOString() } : p) })),
                }) }));
            },
            cambiarEstadoOrden: (ordenId, estado) => {
                set((state) => ({
                    ordenes: state.ordenes.map((orden) => orden.id === ordenId
                        ? { ...orden, estado, fechaCierre: estado === 'PAGADA' ? new Date().toISOString() : orden.fechaCierre }
                        : orden),
                    ...(estado === 'PAGADA' && get().ordenActivaId === ordenId
                        ? { ordenActivaId: null, comensalSeleccionadoId: null } : {}),
                }));
            },
            comensalSeleccionadoId: null,
            consecutivos: {
                mesa: 0,
                paraLlevar: 0,
                delivery: 0,
            },

            obtenerOrdenActiva: () => {
                const { ordenes, ordenActivaId } = get();

                if (!ordenActivaId) return null;

                return ordenes.find((orden) => orden.id === ordenActivaId) ?? null;
            },

            obtenerOrdenPorMesa: (mesaId) => {
                return (
                    get().ordenes.find(
                        (orden) => orden.mesaId === mesaId && esOrdenAbierta(orden)
                    ) ?? null
                );
            },

            obtenerOrdenesParaLlevarAbiertas: () => {
                return get().ordenes.filter(
                    (orden) => orden.tipo === 'PARA_LLEVAR' && esOrdenAbierta(orden)
                );
            },

            crearOrden: ({
                mesaId,
                seccionId,
                tipo,
                cantidadComensales,
                clienteNombre,
                clienteTelefono,
            }) => {
                if (mesaId) {
                    if (useMesaStore.getState().mesas.find((m) => m.id === mesaId)?.estado === 'RESERVADA') {
                        throw new Error('Confirma la llegada de la reserva antes de crear una orden.');
                    }
                    const ordenExistente = get().obtenerOrdenPorMesa(mesaId);

                    if (ordenExistente) {
                        set({
                            ordenActivaId: ordenExistente.id,
                            comensalSeleccionadoId:
                                ordenExistente.comensales[0]?.id ?? null,
                        });

                        return ordenExistente;
                    }
                }

                const consecutivosActuales = get().consecutivos;
                const siguienteConsecutivo = obtenerSiguienteConsecutivo(
                    tipo,
                    consecutivosActuales
                );

                const folio = generarFolio(tipo, siguienteConsecutivo);

                const comensales = crearComensales(cantidadComensales, tipo);

                const nuevaOrden: Orden = {
                    id: `ORD-${Date.now()}-${crearId()}`,
                    folio,
                    mesaId,
                    seccionId,
                    tipo,
                    clienteNombre: clienteNombre?.trim() || undefined,
                    clienteTelefono: clienteTelefono?.trim() || undefined,
                    estado: 'ABIERTA',
                    fechaApertura: new Date().toISOString(),
                    comensales,
                };

                set((state) => ({
                    ordenes: [...state.ordenes, nuevaOrden],
                    ordenActivaId: nuevaOrden.id,
                    comensalSeleccionadoId: comensales[0]?.id ?? null,
                    consecutivos: actualizarConsecutivo(
                        tipo,
                        state.consecutivos,
                        siguienteConsecutivo
                    ),
                }));

                return nuevaOrden;
            },

            activarOrden: (ordenId) => {
                const orden = get().ordenes.find((item) => item.id === ordenId);

                set({
                    ordenActivaId: ordenId,
                    comensalSeleccionadoId: orden?.comensales[0]?.id ?? null,
                });
            },

            activarOrdenPorMesa: (mesaId) => {
                const orden = get().obtenerOrdenPorMesa(mesaId);

                if (!orden) return null;

                set({
                    ordenActivaId: orden.id,
                    comensalSeleccionadoId: orden.comensales[0]?.id ?? null,
                });

                return orden;
            },

            seleccionarComensal: (comensalId) => {
                set({ comensalSeleccionadoId: comensalId });
            },

            agregarProducto: ({
                comensalId,
                producto,
                cantidad,
                modificadores,
                observaciones,
            }) => {
                const ordenActivaId = get().ordenActivaId;
                if (!ordenActivaId || !['ABIERTA', 'ENVIADA_COCINA'].includes(get().obtenerOrdenActiva()?.estado ?? '')) return;

                const cantidadFinal = modificadores.length > 0 ? 1 : cantidad;

                const productoOrden: ProductoOrden = {
                    id: crearId(),
                    productoId: producto.id,
                    nombre: producto.nombre,
                    cantidad: cantidadFinal,
                    precioBase: producto.precio,
                    subtotal: calcularSubtotalProducto(
                        producto.precio,
                        cantidadFinal,
                        modificadores
                    ),
                    modificadores,
                    observaciones,
                    estado: 'ACTIVO',
                    enviadoACocina: false,
                    estacionDestino: producto.estacionDestino ?? 'COCINA',
                    requiereComanda: producto.requiereComanda ?? true,
                    fechaCreacion: new Date().toISOString(),
                    usuarioCreacion: obtenerResponsable().usuarioNombre,
                };

                set((state) => ({
                    ordenes: state.ordenes.map((orden) => {
                        if (orden.id !== ordenActivaId) return orden;

                        const comensales = orden.comensales.map((comensal) => {
                            if (comensal.id !== comensalId) return comensal;

                            const productos = [...comensal.productos, productoOrden];

                            return {
                                ...comensal,
                                productos,
                                subtotal: calcularSubtotalComensal(productos),
                            };
                        });

                        return {
                            ...orden,
                            comensales,
                        };
                    }),
                }));
            },

            actualizarProducto: ({
                comensalId,
                productoOrdenId,
                cantidad,
                modificadores,
                observaciones,
            }) => {
                const ordenActivaId = get().ordenActivaId;
                if (!ordenActivaId || !['ABIERTA', 'ENVIADA_COCINA'].includes(get().obtenerOrdenActiva()?.estado ?? '')) return;

                const cantidadFinal = modificadores.length > 0 ? 1 : cantidad;

                set((state) => ({
                    ordenes: state.ordenes.map((orden) => {
                        if (orden.id !== ordenActivaId) return orden;

                        const comensales = orden.comensales.map((comensal) => {
                            if (comensal.id !== comensalId) return comensal;

                            const productos = comensal.productos.map((producto) => {
                                if (producto.id !== productoOrdenId || producto.enviadoACocina || producto.estado === 'CANCELADO') return producto;

                                return {
                                    ...producto,
                                    cantidad: cantidadFinal,
                                    modificadores,
                                    observaciones,
                                    subtotal: calcularSubtotalProducto(
                                        producto.precioBase,
                                        cantidadFinal,
                                        modificadores
                                    ),
                                    fechaModificacion: new Date().toISOString(),
                                    usuarioModificacion: obtenerResponsable().usuarioNombre,
                                };
                            });

                            return {
                                ...comensal,
                                productos,
                                subtotal: calcularSubtotalComensal(productos),
                            };
                        });

                        return {
                            ...orden,
                            comensales,
                        };
                    }),
                }));
            },

            cancelarProducto: ({ comensalId, productoOrdenId, motivo }) => {
                const ordenActivaId = get().ordenActivaId;
                if (!ordenActivaId || !['ABIERTA', 'ENVIADA_COCINA'].includes(get().obtenerOrdenActiva()?.estado ?? '')) return;
                if (!motivo.trim()) throw new Error('El motivo de cancelación es obligatorio.');
                const producto = get().obtenerOrdenActiva()?.comensales.find((c) => c.id === comensalId)?.productos.find((p) => p.id === productoOrdenId);
                if (producto && producto.estado !== 'CANCELADO') useInventarioStore.getState().perderElaboracion(producto.id, motivo);

                set((state) => ({
                    ordenes: state.ordenes.map((orden) => {
                        if (orden.id !== ordenActivaId) return orden;

                        const comensales = orden.comensales.map((comensal) => {
                            if (comensal.id !== comensalId) return comensal;

                            const productos = comensal.productos.map((producto) => {
                                if (producto.id !== productoOrdenId) return producto;

                                return {
                                    ...producto,
                                    estado: 'CANCELADO' as const,
                                    motivoCancelacion: motivo,
                                    fechaCancelacion: new Date().toISOString(),
                                    usuarioCancelacion: obtenerResponsable().usuarioNombre,
                                };
                            });

                            return {
                                ...comensal,
                                productos,
                                subtotal: calcularSubtotalComensal(productos),
                            };
                        });

                        return {
                            ...orden,
                            comensales,
                        };
                    }),
                }));
            },

            duplicarProducto: ({ comensalId, productoOrdenId }) => {
                const ordenActivaId = get().ordenActivaId;
                if (!ordenActivaId || !['ABIERTA', 'ENVIADA_COCINA'].includes(get().obtenerOrdenActiva()?.estado ?? '')) return;

                set((state) => ({
                    ordenes: state.ordenes.map((orden) => {
                        if (orden.id !== ordenActivaId) return orden;

                        const comensales = orden.comensales.map((comensal) => {
                            if (comensal.id !== comensalId) return comensal;

                            const productoOriginal = comensal.productos.find(
                                (producto) => producto.id === productoOrdenId
                            );

                            if (!productoOriginal) return comensal;

                            const productoDuplicado: ProductoOrden = {
                                ...productoOriginal,
                                id: crearId(),
                                estado: 'ACTIVO',
                                enviadoACocina: false,
                                fechaEnvioCocina: undefined,
                                fechaEstadoCocina: undefined,
                                fechaCreacion: new Date().toISOString(),
                                usuarioCreacion: obtenerResponsable().usuarioNombre,
                                fechaModificacion: undefined,
                                usuarioModificacion: undefined,
                                motivoCancelacion: undefined,
                                fechaCancelacion: undefined,
                                usuarioCancelacion: undefined,
                            };

                            const productos = [...comensal.productos, productoDuplicado];

                            return {
                                ...comensal,
                                productos,
                                subtotal: calcularSubtotalComensal(productos),
                            };
                        });

                        return {
                            ...orden,
                            comensales,
                        };
                    }),
                }));
            },

            calcularTotalOrdenActiva: () => {
                return calcularTotalOrden(get().obtenerOrdenActiva());
            },

            calcularTotalPorMesa: (mesaId) => {
                return calcularTotalOrden(get().obtenerOrdenPorMesa(mesaId));
            },

            calcularTotalPorOrdenId: (ordenId) => {
                const orden = get().ordenes.find((item) => item.id === ordenId) ?? null;

                return calcularTotalOrden(orden);
            },

            limpiarOrdenActiva: () => {
                set({
                    ordenActivaId: null,
                    comensalSeleccionadoId: null,
                });
            },
        }),
        {
            name: 'nexo-pos-ordenes',
        }
    )
);
