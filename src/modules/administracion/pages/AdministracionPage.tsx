import { Link } from 'react-router-dom';
import { useAdminStore } from '../store/admin.store';
import type { Permiso } from '../types/admin.types';
import { DatosMuestraPanel } from '../components/DatosMuestraPanel';

const secciones: { titulo: string; detalle: string; ruta: string; permiso: Permiso }[] = [
    { titulo: 'Usuarios y roles', detalle: 'Personal, perfiles y permisos de operación.', ruta: '/administracion/usuarios', permiso: 'USUARIOS' },
    { titulo: 'Inventario e insumos', detalle: 'Existencias, compras, proveedores, mermas y conteos físicos.', ruta: '/administracion/inventario', permiso: 'INVENTARIO' },
    { titulo: 'Recetas y costos', detalle: 'Ingredientes, rendimientos y precios sugeridos.', ruta: '/administracion/recetas', permiso: 'RECETAS' },
    { titulo: 'Restaurante', detalle: 'Datos del negocio y objetivo de costo de ingredientes.', ruta: '/administracion/restaurante', permiso: 'CONFIGURACION' },
    { titulo: 'Áreas y plano', detalle: 'Distribución de mesas y áreas del restaurante.', ruta: '/ajustes', permiso: 'CONFIGURACION' },
    { titulo: 'Menú', detalle: 'Productos, precios, categorías y modificadores.', ruta: '/menu', permiso: 'MENU' },
];
export function AdministracionPage() {
    const { usuarios, roles, usuarioActivoId, configuracion } = useAdminStore();
    const usuario = usuarios.find((u) => u.id === usuarioActivoId && u.activo);
    const permitidos = roles.find((r) => r.id === usuario?.rolId)?.permisos ?? [];
    return <section className="space-y-5 p-4 md:p-6"><div><h1 className="text-3xl font-bold">Administración</h1><p className="mt-2 text-slate-500">{configuracion.nombre} · {configuracion.sucursal}</p></div>
        {['USUARIOS', 'CONFIGURACION', 'MENU', 'COMPRAS', 'VER_COSTOS', 'RECETAS', 'MERMA', 'AJUSTAR_INVENTARIO'].every((p) => permitidos.includes(p as Permiso)) && <DatosMuestraPanel />}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{secciones.filter((s) => permitidos.includes(s.permiso)).map((s) => <Link key={s.ruta} to={s.ruta} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-blue-500"><h2 className="text-xl font-bold">{s.titulo}</h2><p className="mt-2 text-slate-500">{s.detalle}</p></Link>)}</div>
        {!secciones.some((s) => permitidos.includes(s.permiso)) && <p>Tu perfil no tiene secciones administrativas habilitadas.</p>}
    </section>;
}
