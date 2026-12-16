import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { permisos, type ConfiguracionRestaurante, type Permiso, type Rol, type Usuario } from '../types/admin.types';

const rolesIniciales: Rol[] = [
    { id: 'administrador', nombre: 'Administrador', permisos: Object.keys(permisos) as Permiso[] },
    { id: 'cajero', nombre: 'Cajero', permisos: ['CAJA', 'REPORTES', 'MESAS'] },
    { id: 'mesero', nombre: 'Mesero', permisos: ['MESAS'] },
    { id: 'cocina', nombre: 'Cocina', permisos: ['COCINA'] },
    { id: 'almacen', nombre: 'Almacén', permisos: ['INVENTARIO', 'COMPRAS', 'VER_COSTOS', 'MERMA', 'AJUSTAR_INVENTARIO', 'RECETAS'] },
];
interface AdminStore {
    usuarios: Usuario[];
    roles: Rol[];
    usuarioActivoId: string;
    configuracion: ConfiguracionRestaurante;
    seleccionarUsuario: (id: string) => void;
    guardarUsuario: (usuario: Usuario) => void;
    guardarRol: (rol: Rol) => void;
    guardarConfiguracion: (configuracion: ConfiguracionRestaurante) => void;
}
export const useAdminStore = create<AdminStore>()(persist((set, get) => ({
    usuarios: [{ id: 'admin-local', nombre: 'Administrador', correo: '', rolId: 'administrador', activo: true }],
    roles: rolesIniciales,
    usuarioActivoId: 'admin-local',
    configuracion: { nombre: 'NEXO RESTAURANT', sucursal: 'Principal', telefono: '', direccion: '', costoObjetivoPorcentaje: 30 },
    seleccionarUsuario: (id) => {
        if (!get().usuarios.some((u) => u.id === id && u.activo)) throw new Error('Selecciona un usuario activo.');
        set({ usuarioActivoId: id });
    },
    guardarUsuario: (usuario) => {
        exigirPermiso('USUARIOS');
        if (!usuario.id || !usuario.nombre.trim() || usuario.nombre.trim().length > 100) throw new Error('Captura un nombre de hasta 100 caracteres.');
        if (!get().roles.some((r) => r.id === usuario.rolId)) throw new Error('Selecciona un rol existente.');
        const correo = usuario.correo.trim().toLowerCase();
        if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error('El correo no es válido.');
        if (correo && get().usuarios.some((u) => u.id !== usuario.id && u.correo === correo)) throw new Error('Ese correo ya está registrado.');
        if (usuario.id === get().usuarioActivoId && (!usuario.activo || !get().roles.find((r) => r.id === usuario.rolId)?.permisos.includes('USUARIOS'))) throw new Error('Conserva el acceso administrativo de tu perfil actual.');
        const normalizado = { ...usuario, nombre: usuario.nombre.trim(), correo };
        const usuarios = get().usuarios.some((u) => u.id === usuario.id) ? get().usuarios.map((u) => u.id === usuario.id ? normalizado : u) : [...get().usuarios, normalizado];
        if (!usuarios.some((u) => u.activo && u.rolId === 'administrador')) throw new Error('Debe existir al menos un administrador activo.');
        set({ usuarios });
    },
    guardarRol: (rol) => {
        exigirPermiso('USUARIOS');
        if (!rol.id || !rol.nombre.trim() || rol.nombre.trim().length > 60) throw new Error('Captura un nombre de rol de hasta 60 caracteres.');
        if (get().roles.some((r) => r.id !== rol.id && r.nombre.toLowerCase() === rol.nombre.trim().toLowerCase())) throw new Error('Ya existe ese rol.');
        if (rol.permisos.some((p) => !Object.hasOwn(permisos, p))) throw new Error('Permiso inválido.');
        if ((rol.permisos.includes('COMPRAS') || rol.permisos.includes('RECETAS')) && !rol.permisos.includes('VER_COSTOS')) throw new Error('Compras y recetas requieren el permiso Consultar costos.');
        if (rol.permisos.some((p) => ['COMPRAS', 'MERMA', 'AJUSTAR_INVENTARIO'].includes(p)) && !rol.permisos.includes('INVENTARIO')) throw new Error('Compras, mermas y ajustes requieren el permiso Consultar inventario.');
        const normalizado = { ...rol, nombre: rol.nombre.trim(), permisos: rol.id === 'administrador' ? Object.keys(permisos) as Permiso[] : [...new Set(rol.permisos)] };
        set((s) => ({ roles: s.roles.some((r) => r.id === rol.id) ? s.roles.map((r) => r.id === rol.id ? normalizado : r) : [...s.roles, normalizado] }));
    },
    guardarConfiguracion: (configuracion) => {
        exigirPermiso('CONFIGURACION');
        if (!configuracion.nombre.trim() || !configuracion.sucursal.trim()) throw new Error('Indica el nombre del restaurante y la sucursal.');
        if (!Number.isFinite(configuracion.costoObjetivoPorcentaje) || configuracion.costoObjetivoPorcentaje <= 0 || configuracion.costoObjetivoPorcentaje >= 100) throw new Error('El costo objetivo debe ser mayor que 0 y menor que 100%.');
        set({ configuracion: { ...configuracion, nombre: configuracion.nombre.trim(), sucursal: configuracion.sucursal.trim() } });
    },
}), { name: 'nexo-pos-admin' }));

export function tienePermiso(permiso: Permiso) {
    const { usuarios, usuarioActivoId, roles } = useAdminStore.getState();
    const usuario = usuarios.find((u) => u.id === usuarioActivoId && u.activo);
    return Boolean(usuario && roles.find((r) => r.id === usuario.rolId)?.permisos.includes(permiso));
}
export function exigirPermiso(permiso: Permiso) {
    if (!tienePermiso(permiso)) throw new Error('Tu perfil no tiene permiso para realizar esta operación.');
}
export function obtenerResponsable() {
    const { usuarios, usuarioActivoId } = useAdminStore.getState();
    const usuario = usuarios.find((u) => u.id === usuarioActivoId && u.activo);
    if (!usuario) throw new Error('Selecciona un perfil activo.');
    return { usuarioId: usuario.id, usuarioNombre: usuario.nombre };
}
