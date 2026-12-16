import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useCajaStore } from './caja.store';
import { resumirPagos, type TotalesCorte } from '../utils/corte';
import { exigirPermiso, obtenerResponsable } from '../../administracion/store/admin.store';

export interface Corte {
    id: string;
    fecha: string;
    pagosIds: string[];
    totales: TotalesCorte;
    efectivoContado: number;
    diferencia: number;
    usuarioId?: string;
    usuarioNombre?: string;
}

interface CorteStore {
    cortes: Corte[];
    cerrarCorte: (efectivoContado: number) => Corte;
}

export const useCorteStore = create<CorteStore>()(persist((set, get) => ({
    cortes: [],
    cerrarCorte: (efectivoContado) => {
        exigirPermiso('CAJA');
        if (!Number.isFinite(efectivoContado) || efectivoContado < 0 || efectivoContado > 99999999.99) throw new Error('Captura un efectivo contado válido.');
        const incluidos = new Set(get().cortes.flatMap((c) => c.pagosIds));
        const pagos = useCajaStore.getState().cuentas.flatMap((c) => c.pagos).filter((p) => !incluidos.has(p.id));
        if (!pagos.length) throw new Error('No hay pagos nuevos para cerrar un corte.');
        const totales = resumirPagos(pagos);
        const contado = Math.round(efectivoContado * 100) / 100;
        const corte: Corte = { id: crypto.randomUUID(), fecha: new Date().toISOString(), pagosIds: pagos.map((p) => p.id),
            totales, efectivoContado: contado, diferencia: Math.round((contado - totales.efectivo) * 100) / 100, ...obtenerResponsable() };
        set((s) => ({ cortes: [...s.cortes, corte] }));
        return corte;
    },
}), { name: 'nexo-pos-cortes' }));
