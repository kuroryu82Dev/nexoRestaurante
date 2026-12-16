import type { ProductoOrden } from '../../ordenes/types/orden.types';
import { useInventarioStore } from '../store/inventario.store';

export function consumirProductosOrden(productos: ProductoOrden[], folio: string) {
    const { recetas, consumir } = useInventarioStore.getState();
    const solicitudes = productos.filter((p) => p.estado !== 'CANCELADO').map((producto) => {
        const base = recetas.find((r) => r.activa && r.destino === 'PRODUCTO' && r.destinoId === producto.productoId);
        const adicionales = producto.modificadores.flatMap((m) => {
            const receta = recetas.find((r) => r.activa && r.destino === 'MODIFICADOR' && r.destinoId === m.modificadorId);
            return receta ? [{ recetaId: receta.id, cantidad: m.cantidad * producto.cantidad }] : [];
        });
        return { referencia: producto.id, descripcion: `${folio} · ${producto.cantidad} × ${producto.nombre}`,
            recetas: [...(base ? [{ recetaId: base.id, cantidad: producto.cantidad }] : []), ...adicionales] };
    }).filter((s) => s.recetas.length);
    if (solicitudes.length) consumir(solicitudes);
}
