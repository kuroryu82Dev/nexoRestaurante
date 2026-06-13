export type TipoModificador = 'CHECKBOX' | 'RADIO' | 'CANTIDAD';

export interface Modificador {
    id: string;
    nombre: string;
    precio: number;
    tipo: TipoModificador;
    obligatorio: boolean;
    grupo: string;
    activo: boolean;
}