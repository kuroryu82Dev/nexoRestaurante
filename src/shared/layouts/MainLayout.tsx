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
import { NavLink, Outlet } from 'react-router-dom';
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
} from 'lucide-react';

const menu = [
    { label: 'Mesas', path: '/mesas', icon: LayoutDashboard },
    { label: 'Para llevar', path: '/para-llevar', icon: ShoppingBag },
    { label: 'Cocina', path: '/cocina', icon: ChefHat },
    { label: 'Menú', path: '/menu', icon: Utensils },
    { label: 'Pagos', path: '/pagos', icon: CreditCard },
    { label: 'Reportes', path: '/reportes', icon: BarChart3 },
    { label: 'Ajustes', path: '/ajustes', icon: Settings },
];

export function MainLayout() {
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
                    {menu.map((item) => {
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
                    <p className="font-semibold">Roberto</p>

                    <p className="text-sm text-slate-400">Mesero</p>
                </div>
            </aside>

            <main className="h-full min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
                <Outlet />
            </main>
        </div>
    );
}
