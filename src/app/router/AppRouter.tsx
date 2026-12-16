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

export function AppRouter() {
    return (
        <Routes>
            <Route element={<MainLayout />}>
                <Route path="/mesas" element={<MesasPage />} />
                <Route path="/para-llevar" element={<ParaLlevarPage />} />
                <Route path="/ordenes/nueva" element={<OrdenPage />} />
                <Route path="/ordenes/:mesaId" element={<OrdenPage />} />
                <Route path="/pagos" element={<CajaPage />} />
                <Route path="/cocina" element={<CocinaPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/reportes" element={<ReportesPage />} />
                <Route path="/ajustes" element={<AjustesPage />} />
                <Route path="*" element={<Navigate to="/mesas" replace />} />
            </Route>
        </Routes>
    );
}
