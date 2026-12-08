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
import type { Mesa, MesaEstado } from '../types/mesa.types';

interface MesaStore {
    mesas: Mesa[];

    setMesas: (mesas: Mesa[]) => void;

    abrirMesa: (mesaId: string, comensales: number) => void;

    actualizarTotalMesa: (mesaId: string, total: number) => void;

    liberarMesa: (mesaId: string) => void;
    cambiarEstadoMesa: (mesaId: string, estado: MesaEstado) => void;
}

export const useMesaStore = create<MesaStore>()(
    persist(
        (set) => ({
            mesas: [],
            cambiarEstadoMesa: (mesaId, estado) => {
                set((state) => ({ mesas: state.mesas.map((mesa) => mesa.id === mesaId ? { ...mesa, estado } : mesa) }));
            },

            setMesas: (mesas) => {
                set({ mesas });
            },

            abrirMesa: (mesaId, comensales) => {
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
        }
    )
);
