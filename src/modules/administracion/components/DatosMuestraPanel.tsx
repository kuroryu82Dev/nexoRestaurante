import { useDatosMuestraStore } from '../store/datosMuestra.store';
import { useAccionAdmin } from '../hooks/useAccionAdmin';
import { Avisos } from './Avisos';
import { boton } from '../utils/presentacion';

export function DatosMuestraPanel() {
    const { fechaCarga, cargar } = useDatosMuestraStore();
    const accion = useAccionAdmin();
    return <div className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50 p-5">
        <h2 className="text-xl font-bold text-blue-950">Datos de muestra</h2>
        <p className="text-sm text-blue-900">Carga 5 usuarios, 11 insumos, 3 proveedores, 3 compras, 4 productos y 6 recetas. Incluye vino por copa, producción, una elaboración perdida, mermas y ajustes de conteo.</p>
        <p className="text-sm text-blue-900">Los ejemplos llevan “muestra” en el nombre. Se agregan a tu información y conservan los registros, precios y configuración que ya capturaste.</p>
        <Avisos {...accion} />
        {fechaCarga ? <p role="status" className="font-semibold text-green-800">Muestras cargadas el {new Date(fechaCarga).toLocaleString('es-MX')}. Ya puedes revisarlas y editarlas en las secciones administrativas.</p>
            : <button type="button" className={boton} onClick={() => accion.ejecutar(cargar, 'Datos de muestra cargados. Explora Inventario, Recetas y Usuarios.')}>Cargar datos de muestra</button>}
    </div>;
}
