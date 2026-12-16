/*
|--------------------------------------------------------------------------
| Archivo: AppRouter.tsx
|--------------------------------------------------------------------------
| Función:
| Define las rutas principales del sistema POS.
| Conecta el layout general con los módulos de mesas, órdenes y para llevar.
|--------------------------------------------------------------------------
| Módulo: App
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - React Router
|--------------------------------------------------------------------------
*/

import { Navigate, Route, Routes } from 'react-router-dom';

import { MainLayout } from '../../shared/layouts/MainLayout';
import { MesasPage } from '../../modules/mesas/pages/MesasPages';
import { OrdenPage } from '../../modules/ordenes/pages/OrdenPage';
import { ParaLlevarPage } from '../../modules/para-llevar/pages/ParaLlevarPage';
import { CajaPage } from '../../modules/caja/pages/CajaPage';
import { CocinaPage } from '../../modules/cocina/pages/CocinaPage';
import { MenuPage } from '../../modules/catalogo/pages/MenuPage';
import { ReportesPage } from '../../modules/reportes/pages/ReportesPage';
import { AjustesPage } from '../../modules/ajustes/pages/AjustesPage';
import { Acceso } from '../../modules/administracion/components/Acceso';
import { AdministracionPage } from '../../modules/administracion/pages/AdministracionPage';
import { UsuariosPage } from '../../modules/administracion/pages/UsuariosPage';
import { RestaurantePage } from '../../modules/administracion/pages/RestaurantePage';
import { InventarioPage } from '../../modules/inventario/pages/InventarioPage';
import { RecetasPage } from '../../modules/inventario/pages/RecetasPage';

export function AppRouter() {
    return (
        <Routes>
            <Route element={<MainLayout />}>
                <Route path="/mesas" element={<Acceso permiso="MESAS"><MesasPage /></Acceso>} />
                <Route path="/para-llevar" element={<Acceso permiso="MESAS"><ParaLlevarPage /></Acceso>} />
                <Route path="/ordenes/nueva" element={<Acceso permiso="MESAS"><OrdenPage /></Acceso>} />
                <Route path="/ordenes/:mesaId" element={<Acceso permiso="MESAS"><OrdenPage /></Acceso>} />
                <Route path="/pagos" element={<Acceso permiso="CAJA"><CajaPage /></Acceso>} />
                <Route path="/cocina" element={<Acceso permiso="COCINA"><CocinaPage /></Acceso>} />
                <Route path="/menu" element={<Acceso permiso="MENU"><MenuPage /></Acceso>} />
                <Route path="/reportes" element={<Acceso permiso="REPORTES"><ReportesPage /></Acceso>} />
                <Route path="/ajustes" element={<Acceso permiso="CONFIGURACION"><AjustesPage /></Acceso>} />
                <Route path="/administracion" element={<AdministracionPage />} />
                <Route path="/administracion/usuarios" element={<Acceso permiso="USUARIOS"><UsuariosPage /></Acceso>} />
                <Route path="/administracion/restaurante" element={<Acceso permiso="CONFIGURACION"><RestaurantePage /></Acceso>} />
                <Route path="/administracion/inventario" element={<Acceso permiso="INVENTARIO"><InventarioPage /></Acceso>} />
                <Route path="/administracion/recetas" element={<Acceso permiso="RECETAS"><RecetasPage /></Acceso>} />
                <Route path="*" element={<Navigate to="/mesas" replace />} />
            </Route>
        </Routes>
    );
}
