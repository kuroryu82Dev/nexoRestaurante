export type TipoProducto =
    | 'NORMAL'
    | 'POR_PESO'
    | 'COMBO'
    | 'BUFFET';

export type EstacionDestino =
    | 'COCINA'
    | 'BARRA'
    | 'POSTRES'
    | 'CAFETERIA';

export interface Producto {
    id: string;
    categoriaId: string;
    nombre: string;
    descripcion?: string;
    imagenUrl?: string;
    precio: number;
    tipo: TipoProducto;
    estacionDestino: EstacionDestino;
    modificadoresIds: string[];
    disponible: boolean;
    activo: boolean;
    controlaInventario: boolean;
    requiereComanda: boolean;
    tiempoPreparacionMinutos: number;
}
