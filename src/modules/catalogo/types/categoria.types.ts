export interface Categoria {
    id: string;
    nombre: string;
    descripcion?: string;
    icono?: string;
    activa: boolean;
    orden: number;
}