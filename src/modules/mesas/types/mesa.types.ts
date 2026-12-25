export type MesaEstado = 'LIBRE' | 'OCUPADA' | 'CUENTA' | 'RESERVADA';

export type MesaForma = 'CUADRADA' | 'REDONDA' | 'RECTANGULAR';

export interface DatosReservaMesa {
    nombre: string;
    telefono: string;
    fechaHora: string;
    comensales: number;
    notas: string;
}

export interface ReservaMesa extends DatosReservaMesa {
    id: string;
    fechaCreacion: string;
}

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
    reserva?: ReservaMesa;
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
