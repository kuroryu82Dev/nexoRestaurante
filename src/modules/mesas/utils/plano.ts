import type { Mesa } from '../types/mesa.types';

export const PLANO_ANCHO = 1000;
export const PLANO_ALTO = 600;

export function validarUbicacion(mesa: Mesa, otras: Mesa[]) {
    const { x, y } = mesa.posicion;
    const { width, height } = mesa.dimension;
    if (![x, y, width, height].every(Number.isFinite) || width < 70 || height < 70 || width > 240 || height > 240) {
        throw new Error('Las dimensiones deben estar entre 70 y 240.');
    }
    if (mesa.forma !== 'RECTANGULAR' && width !== height) throw new Error('Las mesas cuadradas y redondas deben tener el mismo ancho y alto.');
    if (x < 0 || y < 0 || x + width > PLANO_ANCHO || y + height > PLANO_ALTO) throw new Error('La mesa debe quedar dentro del plano.');
    if (otras.some((otra) => otra.id !== mesa.id && otra.seccionId === mesa.seccionId
        && x < otra.posicion.x + otra.dimension.width && x + width > otra.posicion.x
        && y < otra.posicion.y + otra.dimension.height && y + height > otra.posicion.y)) {
        throw new Error('La mesa se superpone con otra. Elige un espacio libre.');
    }
}

export function buscarEspacio(mesas: Mesa[], seccionId: string) {
    for (let y = 20; y <= PLANO_ALTO - 120; y += 140) {
        for (let x = 20; x <= PLANO_ANCHO - 120; x += 140) {
            if (!mesas.some((mesa) => mesa.seccionId === seccionId
                && x < mesa.posicion.x + mesa.dimension.width && x + 120 > mesa.posicion.x
                && y < mesa.posicion.y + mesa.dimension.height && y + 120 > mesa.posicion.y)) return { x, y };
        }
    }
    throw new Error('No hay espacio disponible. Acomoda las mesas antes de agregar otra.');
}
