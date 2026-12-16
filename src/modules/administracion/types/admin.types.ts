export const permisos = {
    USUARIOS: 'Administrar usuarios y roles', CONFIGURACION: 'Configurar restaurante y áreas',
    MENU: 'Administrar menú', INVENTARIO: 'Consultar inventario', COMPRAS: 'Registrar compras',
    RECETAS: 'Administrar recetas', VER_COSTOS: 'Consultar costos', MERMA: 'Registrar mermas',
    AJUSTAR_INVENTARIO: 'Aplicar conteos y ajustes', REPORTES: 'Consultar reportes y cortes',
    CAJA: 'Operar caja', MESAS: 'Atender mesas y pedidos', COCINA: 'Operar cocina',
} as const;
export type Permiso = keyof typeof permisos;
export interface Rol { id: string; nombre: string; permisos: Permiso[] }
export interface Usuario { id: string; nombre: string; correo: string; rolId: string; activo: boolean }
export interface ConfiguracionRestaurante {
    nombre: string;
    sucursal: string;
    telefono: string;
    direccion: string;
    costoObjetivoPorcentaje: number;
}
