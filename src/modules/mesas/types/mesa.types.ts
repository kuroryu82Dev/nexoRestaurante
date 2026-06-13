export type MesaEstado = 'LIBRE' | 'OCUPADA' | 'CUENTA' | 'RESERVADA';

export type MesaForma = 'CUADRADA' | 'REDONDA' | 'RECTANGULAR';

export interface Mesa {
    id: string;
    seccionId: string;
    seccionNombre: string;
    numero: number;
    nombreVisual: string;
    capacidad: number;
    estado: MesaEstado;
    comensales: number;
    total: number;
    posicion: {
        x: number;
        y: number;
    };
    dimension: {
        width: number;
        height: number;
    };
    forma: MesaForma;
}