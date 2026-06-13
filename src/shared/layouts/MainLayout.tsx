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

import { NavLink, Outlet } from 'react-router-dom';
import {
    BarChart3,
    CreditCard,
    LayoutDashboard,
    Settings,
    ShoppingBag,
    Utensils,
} from 'lucide-react';

const menu = [
    { label: 'Mesas', path: '/mesas', icon: LayoutDashboard },
    { label: 'Para llevar', path: '/para-llevar', icon: ShoppingBag },
    { label: 'Menú', path: '/menu', icon: Utensils },
    { label: 'Pagos', path: '/pagos', icon: CreditCard },
    { label: 'Reportes', path: '/reportes', icon: BarChart3 },
    { label: 'Ajustes', path: '/ajustes', icon: Settings },
];

export function MainLayout() {
    return (
        <div className="flex h-screen overflow-hidden bg-slate-100">
            <aside className="flex h-screen w-64 shrink-0 flex-col bg-slate-950 text-white">
                <div className="border-b border-slate-800 p-6">
                    <h1 className="text-3xl font-bold">NEXO</h1>

                    <p className="text-xs tracking-widest text-slate-400">
                        RESTAURANT POS
                    </p>
                </div>

                <nav className="flex-1 space-y-2 overflow-y-auto p-4">
                    {menu.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-xl px-4 py-3 transition ${isActive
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

                <div className="border-t border-slate-800 p-5">
                    <p className="font-semibold">Roberto</p>

                    <p className="text-sm text-slate-400">Mesero</p>
                </div>
            </aside>

            <main className="h-screen flex-1 overflow-y-auto">
                <Outlet />
            </main>
        </div>
    );
}