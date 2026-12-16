import { Link } from 'react-router-dom';
import { useInventarioStore, costearReceta } from '../store/inventario.store';
import { useAdminStore } from '../../administracion/store/admin.store';
import { moneda } from '../../administracion/utils/presentacion';

export function CostoProducto({ productoId }: { productoId: string }) {
    const inventario = useInventarioStore();
    const admin = useAdminStore();
    const usuario = admin.usuarios.find((u) => u.id === admin.usuarioActivoId && u.activo);
    if (!admin.roles.find((r) => r.id === usuario?.rolId)?.permisos.includes('VER_COSTOS')) return null;
    const receta = inventario.recetas.find((r) => r.activa && r.destino === 'PRODUCTO' && r.destinoId === productoId);
    if (!receta) return <p className="text-xs text-slate-500">Sin receta vinculada para calcular costo.</p>;
    let costo = null;
    try { costo = costearReceta(receta); } catch { /* La receta puede depender de un insumo desactivado. */ }
    if (!costo) return <p className="text-xs text-amber-700">Revisa la receta para calcular el costo.</p>;
    return <div className="rounded-xl bg-green-50 p-3 text-sm"><p>Costo de ingredientes: {moneda(costo.costoUnidad)}</p><p className="font-semibold">Venta sugerida: {moneda(costo.precioSugerido)}</p><Link to="/administracion/recetas" className="text-blue-700">Ver receta y precio</Link></div>;
}
