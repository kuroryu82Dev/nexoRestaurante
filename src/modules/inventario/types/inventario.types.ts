export type Unidad = 'G' | 'KG' | 'ML' | 'L' | 'PZA';
export type UnidadBase = 'G' | 'ML' | 'PZA';
export interface Insumo {
    codigo?: string;
    id: string; nombre: string; categoria: string; unidadBase: UnidadBase;
    presentacionCompra: string; contenidoCompra: number; unidadCompra: Unidad;
    costoReferencia: number; rendimientoPorcentaje: number; minimo: number; activo: boolean;
    medidaCopa?: number;
}
export type OperacionInsumo = 'COMPRA' | 'MERMA' | 'CONTEO' | 'HISTORIAL';
export interface Proveedor { id: string; nombre: string; contacto: string; telefono: string; activo: boolean }
export interface Ingrediente { tipo: 'INSUMO' | 'RECETA'; referenciaId: string; cantidad: number; unidad: Unidad }
export interface Receta {
    id: string; nombre: string; destino: 'PREPARACION' | 'PRODUCTO' | 'MODIFICADOR'; destinoId: string;
    rendimiento: number; unidadRendimiento: Unidad; ingredientes: Ingrediente[];
    instrucciones: string; costoObjetivoPorcentaje: number; activa: boolean; version: number;
}
export interface Movimiento {
    id: string; insumoId: string; tipo: 'COMPRA' | 'CONSUMO' | 'MERMA' | 'AJUSTE';
    cantidad: number; saldoPosterior: number; costoUnitario: number; costoPromedioPosterior: number;
    costoMovimiento: number; motivo: string; referencia: string; fecha: string;
    usuarioId: string; usuarioNombre: string;
}
export interface Compra {
    id: string; proveedorId: string; proveedorNombre: string; documento: string; fecha: string;
    lineas: { insumoId: string; nombre: string; presentaciones: number; cantidadBase: number; costoTotal: number }[];
    total: number; usuarioId: string; usuarioNombre: string;
}
export interface Consumo {
    id: string; referencia: string; descripcion: string; fecha: string; costo: number;
    recetas: { id: string; nombre: string; version: number; cantidad: number }[];
    detalle: { insumoId: string; nombre: string; cantidad: number; costoUnitario: number; mermaEsperada: number }[];
    usuarioId: string; usuarioNombre: string;
}
export interface PerdidaElaboracion { id: string; consumoId: string; motivo: string; fecha: string; costo: number; usuarioId: string; usuarioNombre: string }
export interface SolicitudConsumo {
    referencia: string; descripcion: string;
    recetas: { recetaId: string; cantidad: number }[];
}
