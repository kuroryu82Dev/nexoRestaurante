/*
|--------------------------------------------------------------------------
| Archivo: mesa.store.ts
|--------------------------------------------------------------------------
| Función:
| Store global de mesas usando Zustand.
| Administra el estado visual de las mesas, comensales, total y persistencia
| local para que no se pierda la información al recargar.
|--------------------------------------------------------------------------
| Módulo: Mesas
| Sprint: 2.2.3
|--------------------------------------------------------------------------
| Dependencias:
| - Zustand
|--------------------------------------------------------------------------
*/

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DatosReservaMesa, Mesa, MesaEstado } from '../types/mesa.types';
import type { Seccion } from '../types/seccion.types';
import { mesasIniciales, seccionesIniciales } from '../data/distribucionInicial';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import { validarUbicacion } from '../utils/plano';

export type DatosMesa = Pick<Mesa, 'id' | 'seccionId' | 'numero' | 'nombreVisual' | 'capacidad' | 'posicion' | 'dimension' | 'forma'>;
const ordenesAbiertas = () => useOrdenStore.getState().ordenes.filter((orden) => orden.estado !== 'PAGADA' && orden.estado !== 'CANCELADA');
const validarMesaLibre = (mesa: Mesa) => {
    if (mesa.estado !== 'LIBRE' || ordenesAbiertas().some((orden) => orden.mesaId === mesa.id)) {
        throw new Error('La mesa está en servicio o reservada. Libérala antes de cambiar su configuración.');
    }
};

interface MesaStore {
    mesas: Mesa[];
    secciones: Seccion[];
    guardarSeccion: (datos: { id?: string; nombre: string; descripcion?: string }) => void;
    cambiarActividadSeccion: (id: string, activa: boolean) => void;
    moverSeccion: (id: string, direccion: -1 | 1) => void;
    guardarMesa: (datos: DatosMesa) => void;
    eliminarMesa: (id: string) => void;

    setMesas: (mesas: Mesa[]) => void;

    abrirMesa: (mesaId: string, comensales: number) => void;
    reservarMesa: (mesaId: string, datos: DatosReservaMesa) => void;
    cancelarReservaMesa: (mesaId: string, reservaId?: string) => void;
    confirmarLlegadaReserva: (mesaId: string, reservaId: string) => Mesa;

    actualizarTotalMesa: (mesaId: string, total: number) => void;

    liberarMesa: (mesaId: string) => void;
    cambiarEstadoMesa: (mesaId: string, estado: MesaEstado) => void;
}

export const useMesaStore = create<MesaStore>()(
    persist(
        (set, get) => ({
            mesas: mesasIniciales,
            secciones: seccionesIniciales,
            guardarSeccion: ({ id, nombre, descripcion }) => {
                const limpio = nombre.trim();
                if (!limpio || limpio.length > 60) throw new Error('El nombre del área debe tener entre 1 y 60 caracteres.');
                if ((descripcion?.length ?? 0) > 200) throw new Error('La descripción debe tener hasta 200 caracteres.');
                if (id && !get().secciones.some((s) => s.id === id)) throw new Error('El área ya no existe.');
                if (get().secciones.some((s) => s.id !== id && s.nombre.toLocaleLowerCase('es-MX') === limpio.toLocaleLowerCase('es-MX'))) throw new Error('Ya existe un área con ese nombre.');
                const seccionId = id ?? crypto.randomUUID();
                set((state) => ({
                    secciones: id ? state.secciones.map((s) => s.id === id ? { ...s, nombre: limpio, descripcion: descripcion?.trim() } : s)
                        : [...state.secciones, { id: seccionId, nombre: limpio, descripcion: descripcion?.trim(), activa: true, orden: state.secciones.length + 1 }],
                    mesas: state.mesas.map((mesa) => mesa.seccionId === seccionId ? { ...mesa, seccionNombre: limpio } : mesa),
                }));
            },
            cambiarActividadSeccion: (id, activa) => {
                if (!get().secciones.some((s) => s.id === id)) throw new Error('El área ya no existe.');
                const mesasArea = get().mesas.filter((m) => m.seccionId === id);
                if (!activa && (mesasArea.some((m) => m.estado !== 'LIBRE') || ordenesAbiertas().some((o) => o.seccionId === id || mesasArea.some((m) => m.id === o.mesaId)))) {
                    throw new Error('No puedes desactivar un área con mesas ocupadas, reservadas o cuentas abiertas.');
                }
                set((state) => ({ secciones: state.secciones.map((s) => s.id === id ? { ...s, activa } : s) }));
            },
            moverSeccion: (id, direccion) => {
                if (direccion !== -1 && direccion !== 1) throw new Error('Dirección inválida.');
                const ordenadas = [...get().secciones].sort((a, b) => a.orden - b.orden);
                const indice = ordenadas.findIndex((s) => s.id === id);
                if (indice === -1) throw new Error('El área ya no existe.');
                const destino = indice + direccion;
                if (destino < 0 || destino >= ordenadas.length) return;
                [ordenadas[indice], ordenadas[destino]] = [ordenadas[destino], ordenadas[indice]];
                set({ secciones: ordenadas.map((s, index) => ({ ...s, orden: index + 1 })) });
            },
            guardarMesa: (datos) => {
                const area = get().secciones.find((s) => s.id === datos.seccionId);
                if (!area?.activa) throw new Error('Selecciona un área activa.');
                const existente = get().mesas.find((m) => m.id === datos.id);
                if (existente) validarMesaLibre(existente);
                if (!datos.id || !datos.nombreVisual.trim() || datos.nombreVisual.trim().length > 60) throw new Error('Indica un nombre de mesa de hasta 60 caracteres.');
                if (!Number.isInteger(datos.numero) || datos.numero < 1 || datos.numero > 9999) throw new Error('El número de mesa debe estar entre 1 y 9999.');
                if (!Number.isInteger(datos.capacidad) || datos.capacidad < 1 || datos.capacidad > 100) throw new Error('La capacidad debe estar entre 1 y 100.');
                if (!['CUADRADA', 'REDONDA', 'RECTANGULAR'].includes(datos.forma)) throw new Error('Selecciona una forma válida.');
                if (get().mesas.some((m) => m.id !== datos.id && m.seccionId === datos.seccionId && m.numero === datos.numero)) throw new Error('Ya existe ese número de mesa en el área.');
                const mesa: Mesa = { ...datos, nombreVisual: datos.nombreVisual.trim(), seccionNombre: area.nombre,
                    estado: 'LIBRE', comensales: 0, total: 0, posicion: { ...datos.posicion }, dimension: { ...datos.dimension } };
                validarUbicacion(mesa, get().mesas);
                set((state) => ({ mesas: existente ? state.mesas.map((m) => m.id === mesa.id ? mesa : m) : [...state.mesas, mesa] }));
            },
            eliminarMesa: (id) => {
                const mesa = get().mesas.find((m) => m.id === id);
                if (!mesa) throw new Error('La mesa ya no existe.');
                validarMesaLibre(mesa);
                set((state) => ({ mesas: state.mesas.filter((m) => m.id !== id) }));
            },
            cambiarEstadoMesa: (mesaId, estado) => {
                set((state) => ({ mesas: state.mesas.map((mesa) => mesa.id === mesaId ? { ...mesa, estado } : mesa) }));
            },

            setMesas: (mesas) => {
                set({ mesas });
            },

            reservarMesa: (mesaId, datos) => {
                const mesa = get().mesas.find((m) => m.id === mesaId);
                if (!mesa) throw new Error('La mesa ya no existe.');
                validarMesaLibre(mesa);
                if (!get().secciones.some((s) => s.id === mesa.seccionId && s.activa)) throw new Error('El área de la mesa está inactiva.');
                const nombre = datos.nombre.trim();
                const telefono = datos.telefono.trim();
                const fecha = new Date(datos.fechaHora);
                if (!nombre || nombre.length > 100) throw new Error('Indica un nombre de hasta 100 caracteres.');
                if (!/^[+\d\s().-]+$/.test(telefono) || telefono.replace(/\D/g, '').length < 7 || telefono.replace(/\D/g, '').length > 15) throw new Error('Indica un teléfono válido de 7 a 15 dígitos.');
                if (!Number.isFinite(fecha.getTime()) || fecha.getTime() <= Date.now()) throw new Error('Selecciona una fecha y hora futuras.');
                if (!Number.isInteger(datos.comensales) || datos.comensales < 1 || datos.comensales > mesa.capacidad) throw new Error(`La reserva debe ser para entre 1 y ${mesa.capacidad} personas.`);
                if (datos.notas.length > 500) throw new Error('Las notas deben tener hasta 500 caracteres.');
                const reserva = { ...datos, nombre, telefono, notas: datos.notas.trim(), fechaHora: fecha.toISOString(),
                    id: crypto.randomUUID(), fechaCreacion: new Date().toISOString() };
                set((state) => ({ mesas: state.mesas.map((m) => m.id === mesaId
                    ? { ...m, estado: 'RESERVADA', reserva, comensales: reserva.comensales, total: 0 } : m) }));
            },
            cancelarReservaMesa: (mesaId, reservaId) => {
                const mesa = get().mesas.find((m) => m.id === mesaId);
                if (!mesa || mesa.estado !== 'RESERVADA' || (reservaId && mesa.reserva?.id !== reservaId)) throw new Error('La reserva cambió o ya no está activa.');
                if (ordenesAbiertas().some((o) => o.mesaId === mesaId)) throw new Error('La mesa tiene una orden abierta.');
                set((state) => ({ mesas: state.mesas.map((m) => m.id === mesaId
                    ? { ...m, estado: 'LIBRE', reserva: undefined, comensales: 0, total: 0 } : m) }));
            },
            confirmarLlegadaReserva: (mesaId, reservaId) => {
                const mesa = get().mesas.find((m) => m.id === mesaId);
                if (!mesa || mesa.estado !== 'RESERVADA' || !mesa.reserva || mesa.reserva.id !== reservaId) throw new Error('La reserva cambió o ya no está activa.');
                if (ordenesAbiertas().some((o) => o.mesaId === mesaId)) throw new Error('La mesa tiene una orden abierta.');
                const ocupada: Mesa = { ...mesa, estado: 'OCUPADA', reserva: undefined, comensales: mesa.reserva.comensales, total: 0 };
                set((state) => ({ mesas: state.mesas.map((m) => m.id === mesaId ? ocupada : m) }));
                return ocupada;
            },
            abrirMesa: (mesaId, comensales) => {
                const mesa = get().mesas.find((m) => m.id === mesaId);
                if (!mesa) throw new Error('La mesa ya no existe.');
                if (mesa.estado === 'RESERVADA') throw new Error('Confirma la llegada o cancela la reserva antes de abrir la mesa.');
                validarMesaLibre(mesa);
                if (!Number.isInteger(comensales) || comensales < 1 || comensales > 100) throw new Error('Indica entre 1 y 100 comensales.');
                set((state) => ({
                    mesas: state.mesas.map((mesa) =>
                        mesa.id === mesaId
                            ? {
                                ...mesa,
                                estado: 'OCUPADA',
                                comensales,
                                total: 0,
                            }
                            : mesa
                    ),
                }));
            },

            actualizarTotalMesa: (mesaId, total) => {
                set((state) => ({
                    mesas: state.mesas.map((mesa) =>
                        mesa.id === mesaId
                            ? {
                                ...mesa,
                                total,
                            }
                            : mesa
                    ),
                }));
            },

            liberarMesa: (mesaId) => {
                if (get().mesas.find((m) => m.id === mesaId)?.estado === 'RESERVADA') throw new Error('Cancela la reserva antes de liberar la mesa.');
                set((state) => ({
                    mesas: state.mesas.map((mesa) =>
                        mesa.id === mesaId
                            ? {
                                ...mesa,
                                estado: 'LIBRE',
                                comensales: 0,
                                total: 0,
                            }
                            : mesa
                    ),
                }));
            },
        }),
        {
            name: 'nexo-pos-mesas',
            merge: (persistido, actual) => {
                const datos = persistido as Partial<Pick<MesaStore, 'mesas' | 'secciones'>> | undefined;
                const mesas = datos?.mesas ?? actual.mesas;
                const secciones = [...(datos?.secciones ?? actual.secciones)];
                // Conserva áreas de mesas existentes al actualizar desde la versión de ejemplo.
                for (const mesa of mesas) {
                    if (mesa.seccionId && !secciones.some((s) => s.id === mesa.seccionId)) {
                        secciones.push({ id: mesa.seccionId, nombre: mesa.seccionNombre || mesa.seccionId, activa: true, orden: secciones.length + 1 });
                    }
                }
                return { ...actual, mesas, secciones };
            },
        }
    )
);
