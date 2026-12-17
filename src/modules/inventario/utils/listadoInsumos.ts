import type { Insumo, Movimiento } from '../types/inventario.types';
import { saldoInsumo } from '../store/inventario.store';

export const normalizarBusqueda = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export function resumirInsumos(insumos: Insumo[], movimientos: Movimiento[]) {
    const ultimos = new Map<string, Movimiento>();
    for (const movimiento of movimientos) ultimos.set(movimiento.insumoId, movimiento);
    return insumos.map((insumo) => {
        const ultimo = ultimos.get(insumo.id);
        const saldo = saldoInsumo(insumo, ultimo ? [ultimo] : []);
        const estado = !insumo.activo ? 'INACTIVO' : saldo.existencia <= 0 ? 'AGOTADO' : saldo.existencia <= insumo.minimo ? 'BAJO' : 'NORMAL';
        return { insumo, ...saldo, estado };
    });
}

export const unidadesInventario = { G: { factor: 1000, etiqueta: 'kg' }, ML: { factor: 1000, etiqueta: 'L' }, PZA: { factor: 1, etiqueta: 'pzas' } } as const;
