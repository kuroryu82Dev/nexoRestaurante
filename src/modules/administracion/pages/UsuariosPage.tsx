import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminStore } from '../store/admin.store';
import { permisos, type Permiso, type Rol, type Usuario } from '../types/admin.types';
import { boton, campo, secundario } from '../utils/presentacion';
import { useAccionAdmin } from '../hooks/useAccionAdmin';
import { Avisos } from '../components/Avisos';

export function UsuariosPage() {
    const { usuarios, roles, usuarioActivoId, guardarUsuario, guardarRol } = useAdminStore();
    const [usuario, setUsuario] = useState<Usuario | null>(null);
    const [rol, setRol] = useState<Rol | null>(null);
    const accion = useAccionAdmin();
    return <section className="space-y-5 p-4 md:p-6">
        <Link to="/administracion" className="text-blue-700">← Administración</Link>
        <div><h1 className="text-3xl font-bold">Usuarios y roles</h1><p className="mt-2 text-slate-500">Perfiles locales para probar permisos. El inicio de sesión seguro y las contraseñas se habilitarán con el backend.</p></div>
        <Avisos {...accion} />
        <div className="flex flex-wrap gap-3"><button className={boton} onClick={() => { setRol(null); setUsuario({ id: crypto.randomUUID(), nombre: '', correo: '', rolId: 'mesero', activo: true }); }}>Nuevo usuario</button>
            <button className={secundario} onClick={() => { setUsuario(null); setRol({ id: crypto.randomUUID(), nombre: '', permisos: [] }); }}>Nuevo rol</button></div>
        {usuario && <form className="max-w-2xl space-y-4 rounded-2xl bg-white p-5 shadow" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { guardarUsuario(usuario); setUsuario(null); }); }}>
            <h2 className="text-xl font-bold">Datos del usuario</h2>
            <label className="block">Nombre<input autoFocus required maxLength={100} className={campo} value={usuario.nombre} onChange={(e) => setUsuario({ ...usuario, nombre: e.target.value })} /></label>
            <label className="block">Correo (opcional)<input type="email" className={campo} value={usuario.correo} onChange={(e) => setUsuario({ ...usuario, correo: e.target.value })} /></label>
            <label className="block">Rol<select className={campo} value={usuario.rolId} onChange={(e) => setUsuario({ ...usuario, rolId: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select></label>
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={usuario.activo} onChange={(e) => setUsuario({ ...usuario, activo: e.target.checked })} />Usuario activo</label>
            <div className="flex gap-3"><button className={boton}>Guardar usuario</button><button type="button" className={secundario} onClick={() => setUsuario(null)}>Cancelar</button></div>
        </form>}
        {rol && <form className="max-w-3xl space-y-4 rounded-2xl bg-white p-5 shadow" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { guardarRol(rol); setRol(null); }); }}>
            <h2 className="text-xl font-bold">Rol y permisos</h2>
            <label className="block">Nombre del rol<input autoFocus required maxLength={60} className={campo} value={rol.nombre} onChange={(e) => setRol({ ...rol, nombre: e.target.value })} /></label>
            <fieldset disabled={rol.id === 'administrador'} className="grid gap-2 md:grid-cols-2">
                {(Object.entries(permisos) as [Permiso, string][]).map(([clave, etiqueta]) => <label key={clave} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={rol.permisos.includes(clave)} onChange={(e) => setRol({ ...rol, permisos: e.target.checked ? [...rol.permisos, clave] : rol.permisos.filter((p) => p !== clave) })} />{etiqueta}</label>)}
            </fieldset>
            {rol.id === 'administrador' && <p className="text-sm text-slate-500">El administrador conserva todos los permisos.</p>}
            <div className="flex gap-3"><button className={boton}>Guardar rol</button><button type="button" className={secundario} onClick={() => setRol(null)}>Cancelar</button></div>
        </form>}
        <h2 className="text-xl font-bold">Personal</h2>
        <div className="grid gap-3 lg:grid-cols-2">{usuarios.map((u) => <article key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm"><div>
            <h3 className="font-bold">{u.nombre}{u.id === usuarioActivoId ? ' · Perfil actual' : ''}</h3><p className="text-sm text-slate-500">{roles.find((r) => r.id === u.rolId)?.nombre} · {u.activo ? 'Activo' : 'Inactivo'}</p><p className="text-sm">{u.correo}</p></div>
            <button className={secundario} onClick={() => { setRol(null); setUsuario({ ...u }); }}>Editar usuario</button>
        </article>)}</div>
        <h2 className="text-xl font-bold">Roles</h2>
        <div className="grid gap-3 lg:grid-cols-2">{roles.map((r) => <article key={r.id} className="rounded-2xl bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><h3 className="font-bold">{r.nombre}</h3><button className={secundario} onClick={() => { setUsuario(null); setRol({ ...r, permisos: [...r.permisos] }); }}>Editar permisos</button></div><p className="mt-2 text-sm text-slate-500">{r.permisos.map((p) => permisos[p]).join(' · ') || 'Sin permisos asignados'}</p></article>)}</div>
    </section>;
}
