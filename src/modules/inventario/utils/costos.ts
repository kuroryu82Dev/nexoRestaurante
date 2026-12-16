import type { Insumo, Receta, Unidad, UnidadBase } from '../types/inventario.types';

export const dinero = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const cantidad = (n: number) => Math.round(n * 1e6) / 1e6;
export function unidadBase(unidad: Unidad): UnidadBase {
    if (unidad === 'KG' || unidad === 'G') return 'G';
    if (unidad === 'L' || unidad === 'ML') return 'ML';
    if (unidad === 'PZA') return 'PZA';
    throw new Error('Unidad no válida.');
}
export function convertir(valor: number, unidad: Unidad, base: UnidadBase) {
    if (!Number.isFinite(valor) || valor < 0 || valor > 1e9) throw new Error('La cantidad no es válida.');
    if (unidadBase(unidad) !== base) throw new Error(`No se puede convertir ${unidad} a ${base}.`);
    return cantidad(valor * (unidad === 'KG' || unidad === 'L' ? 1000 : 1));
}
export const contenidoBase = (insumo: Insumo) => convertir(insumo.contenidoCompra, insumo.unidadCompra, insumo.unidadBase);
export interface Desglose { insumoId: string; cantidad: number; mermaEsperada: number }

export function desglosarReceta(recetaId: string, salidaBase: number, recetas: Receta[], insumos: Insumo[], visitadas: string[] = []): Desglose[] {
    if (visitadas.includes(recetaId) || visitadas.length > 30) throw new Error('Las recetas contienen una referencia circular o demasiados niveles.');
    const receta = recetas.find((r) => r.id === recetaId && r.activa);
    if (!receta) throw new Error('Una receta o preparación no existe o está inactiva.');
    const rendimiento = convertir(receta.rendimiento, receta.unidadRendimiento, unidadBase(receta.unidadRendimiento));
    if (rendimiento <= 0 || !Number.isFinite(salidaBase) || salidaBase <= 0) throw new Error('El rendimiento y la producción deben ser mayores que cero.');
    const factor = salidaBase / rendimiento;
    return receta.ingredientes.flatMap((ingrediente) => {
        if (ingrediente.tipo === 'RECETA') {
            const preparacion = recetas.find((r) => r.id === ingrediente.referenciaId);
            if (!preparacion || preparacion.destino !== 'PREPARACION') throw new Error('Selecciona una preparación intermedia válida.');
            const salida = convertir(ingrediente.cantidad, ingrediente.unidad, unidadBase(preparacion.unidadRendimiento)) * factor;
            return desglosarReceta(preparacion.id, salida, recetas, insumos, [...visitadas, recetaId]);
        }
        const insumo = insumos.find((i) => i.id === ingrediente.referenciaId && i.activo);
        if (!insumo) throw new Error('Un insumo no existe o está inactivo.');
        const neta = convertir(ingrediente.cantidad, ingrediente.unidad, insumo.unidadBase) * factor;
        const bruta = cantidad(neta / (insumo.rendimientoPorcentaje / 100));
        return [{ insumoId: insumo.id, cantidad: bruta, mermaEsperada: cantidad(bruta - neta) }];
    });
}
export function agruparDesglose(lineas: Desglose[]): Desglose[] {
    const grupos = new Map<string, Desglose>();
    for (const linea of lineas) {
        const anterior = grupos.get(linea.insumoId);
        grupos.set(linea.insumoId, { insumoId: linea.insumoId,
            cantidad: cantidad((anterior?.cantidad ?? 0) + linea.cantidad),
            mermaEsperada: cantidad((anterior?.mermaEsperada ?? 0) + linea.mermaEsperada) });
    }
    return [...grupos.values()];
}
