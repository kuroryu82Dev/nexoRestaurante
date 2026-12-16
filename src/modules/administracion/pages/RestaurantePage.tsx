import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminStore } from '../store/admin.store';
import { Avisos } from '../components/Avisos';
import { Numero } from '../components/Numero';
import { useAccionAdmin } from '../hooks/useAccionAdmin';
import { boton, campo } from '../utils/presentacion';

export function RestaurantePage() {
    const { configuracion, guardarConfiguracion } = useAdminStore();
    const [datos, setDatos] = useState({ ...configuracion });
    const accion = useAccionAdmin();
    return <section className="space-y-5 p-4 md:p-6"><Link to="/administracion" className="text-blue-700">← Administración</Link><h1 className="text-3xl font-bold">Restaurante</h1><Avisos {...accion} />
        <form className="max-w-2xl space-y-4 rounded-2xl bg-white p-5 shadow" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => guardarConfiguracion(datos)); }}>
            <label className="block">Nombre del restaurante<input required maxLength={100} className={campo} value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} /></label>
            <label className="block">Sucursal actual<input required maxLength={100} className={campo} value={datos.sucursal} onChange={(e) => setDatos({ ...datos, sucursal: e.target.value })} /></label>
            <label className="block">Teléfono<input maxLength={30} className={campo} value={datos.telefono} onChange={(e) => setDatos({ ...datos, telefono: e.target.value })} /></label>
            <label className="block">Dirección<textarea maxLength={300} className={campo} value={datos.direccion} onChange={(e) => setDatos({ ...datos, direccion: e.target.value })} /></label>
            <Numero label="Costo objetivo de ingredientes (%)" min={0.01} max={99.99} step="0.01" value={datos.costoObjetivoPorcentaje} onChange={(n) => setDatos({ ...datos, costoObjetivoPorcentaje: n })} />
            <p className="text-sm text-slate-500">Se usará como valor inicial en nuevas recetas. El precio sugerido divide el costo por este porcentaje; no incorpora automáticamente impuestos, mano de obra ni gastos fijos.</p>
            <button className={boton}>Guardar configuración</button>
        </form>
    </section>;
}
