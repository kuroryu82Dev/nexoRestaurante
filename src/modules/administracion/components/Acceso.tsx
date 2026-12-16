import type { ReactNode } from 'react';
import { useAdminStore } from '../store/admin.store';
import type { Permiso } from '../types/admin.types';

export function Acceso({ permiso, children }: { permiso: Permiso; children: ReactNode }) {
    const { usuarios, roles, usuarioActivoId } = useAdminStore();
    const usuario = usuarios.find((u) => u.id === usuarioActivoId && u.activo);
    const permitido = usuario && roles.find((r) => r.id === usuario.rolId)?.permisos.includes(permiso);
    return permitido ? children : <section className="p-6"><h1 className="text-2xl font-bold">Acceso restringido</h1><p className="mt-3 text-slate-600">Tu perfil no tiene acceso a esta sección. Solicita el permiso al administrador.</p></section>;
}
