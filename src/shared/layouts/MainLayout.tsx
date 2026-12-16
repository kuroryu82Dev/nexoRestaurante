/*
|--------------------------------------------------------------------------
| Archivo: MainLayout.tsx
|--------------------------------------------------------------------------
| Función:
| Layout principal del sistema.
| Mantiene fijo el menú lateral y permite scroll únicamente en el contenido.
|--------------------------------------------------------------------------
| Módulo: Shared
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - React Router
| - Lucide React
|--------------------------------------------------------------------------
*/

import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAdminStore } from '../../modules/administracion/store/admin.store';
import type { Permiso } from '../../modules/administracion/types/admin.types';
import {
    BarChart3,
    CreditCard,
    ChefHat,
    LayoutDashboard,
    Maximize,
    Minimize,
    Settings,
    ShoppingBag,
    Utensils,
    BriefcaseBusiness,
} from 'lucide-react';

const menu = [
    { label: 'Mesas', path: '/mesas', icon: LayoutDashboard, permiso: 'MESAS' },
    { label: 'Para llevar', path: '/para-llevar', icon: ShoppingBag, permiso: 'MESAS' },
    { label: 'Cocina', path: '/cocina', icon: ChefHat, permiso: 'COCINA' },
    { label: 'Menú', path: '/menu', icon: Utensils, permiso: 'MENU' },
    { label: 'Pagos', path: '/pagos', icon: CreditCard, permiso: 'CAJA' },
    { label: 'Reportes', path: '/reportes', icon: BarChart3, permiso: 'REPORTES' },
    { label: 'Ajustes', path: '/ajustes', icon: Settings, permiso: 'CONFIGURACION' },
    { label: 'Administración', path: '/administracion', icon: BriefcaseBusiness, permiso: null },
];

export function MainLayout() {
    const admin = useAdminStore();
    const navigate = useNavigate();
    const usuario = admin.usuarios.find((u) => u.id === admin.usuarioActivoId && u.activo);
    const rol = admin.roles.find((r) => r.id === usuario?.rolId);
    const permitidos = rol?.permisos ?? [];
    const [pantallaCompleta, setPantallaCompleta] = useState(
        () => Boolean(document.fullscreenElement)
    );
    const [errorPantallaCompleta, setErrorPantallaCompleta] = useState('');

    useEffect(() => {
        const sincronizar = () => {
            setPantallaCompleta(Boolean(document.fullscreenElement));
            setErrorPantallaCompleta('');
        };
        document.addEventListener('fullscreenchange', sincronizar);
        return () => document.removeEventListener('fullscreenchange', sincronizar);
    }, []);

    const alternarPantallaCompleta = async () => {
        setErrorPantallaCompleta('');
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await document.documentElement.requestFullscreen();
            }
        } catch {
            setErrorPantallaCompleta('El navegador no permitió cambiar a pantalla completa.');
        }
    };

    return (
        <div className="flex h-dvh overflow-hidden bg-slate-100">
            <aside className="flex h-full min-h-0 w-52 shrink-0 flex-col bg-slate-950 text-white xl:w-64">
                <div className="shrink-0 border-b border-slate-800 p-4 xl:p-6">
                    <h1 className="text-3xl font-bold">NEXO</h1>

                    <p className="text-xs tracking-widest text-slate-400">
                        RESTAURANT POS
                    </p>
                </div>

                <nav aria-label="Menú principal" className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3 xl:space-y-2 xl:p-4">
                    {menu.filter((item) => item.permiso === null ? permitidos.some((p) => ['USUARIOS', 'CONFIGURACION', 'INVENTARIO', 'RECETAS', 'MENU'].includes(p)) : permitidos.includes(item.permiso as Permiso)).map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex min-h-11 items-center gap-3 rounded-xl px-4 py-2 transition ${isActive
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-300 hover:bg-slate-800'
                                    }`
                                }
                            >
                                <Icon size={22} />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="shrink-0 border-t border-slate-800 p-4 xl:p-5">
                    {document.fullscreenEnabled && (
                        <button
                            type="button"
                            onClick={alternarPantallaCompleta}
                            className="mb-3 flex min-h-11 w-full items-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-left text-sm hover:bg-slate-700"
                            aria-pressed={pantallaCompleta}
                        >
                            {pantallaCompleta ? <Minimize size={18} /> : <Maximize size={18} />}
                            {pantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
                        </button>
                    )}
                    {errorPantallaCompleta && (
                        <p role="status" className="mb-3 text-sm text-amber-300">
                            {errorPantallaCompleta}
                        </p>
                    )}
                    <label className="block text-xs text-slate-400">Perfil local de prueba
                        <select aria-label="Perfil local de prueba" value={admin.usuarioActivoId} className="mt-2 min-h-11 w-full rounded-xl bg-slate-800 p-2 text-sm text-white" onChange={(e) => {
                            admin.seleccionarUsuario(e.target.value);
                            const siguiente = admin.usuarios.find((u) => u.id === e.target.value);
                            const permisos = admin.roles.find((r) => r.id === siguiente?.rolId)?.permisos ?? [];
                            const inicio = menu.find((m) => m.permiso && permisos.includes(m.permiso as Permiso));
                            navigate(inicio?.path ?? '/administracion');
                        }}>{admin.usuarios.filter((u) => u.activo).map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
                    </label>
                    <p className="mt-2 text-sm text-slate-400">{rol?.nombre} · {admin.configuracion.sucursal}</p>
                </div>
            </aside>

            <main className="h-full min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
                <Outlet />
            </main>
        </div>
    );
}
