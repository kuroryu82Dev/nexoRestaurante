import type { Cuenta } from '../types/pago.types';

export function asignacionesIniciales(ids: string[], cuentas: Cuenta[]): Record<string, string> {
    return Object.fromEntries(ids.map((id) => {
        const cuenta = cuentas.find((c) => c.comensalesIds.includes(id));
        const pagador = cuenta?.pagadorComensalId ?? cuenta?.comensalesIds.find((c) => ids.includes(c));
        return [id, pagador && ids.includes(pagador) ? pagador : id];
    }));
}

export function asignarPagador(asignaciones: Record<string, string>, comensalId: string, pagadorId: string) {
    if (!(comensalId in asignaciones) || !(pagadorId in asignaciones)) return asignaciones;
    const nuevas = { ...asignaciones };
    // Si cambia quien paga un grupo, sus consumos acompañan al nuevo pagador.
    if (comensalId !== pagadorId) {
        Object.keys(nuevas).forEach((id) => {
            if (nuevas[id] === comensalId) nuevas[id] = pagadorId;
        });
    }
    nuevas[comensalId] = pagadorId;
    nuevas[pagadorId] = pagadorId;
    return nuevas;
}
