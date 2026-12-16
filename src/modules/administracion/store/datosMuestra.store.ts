import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { exigirPermiso, useAdminStore } from './admin.store';
import { useCatalogoStore } from '../../catalogo/store/catalogo.store';
import { saldoInsumo, useInventarioStore } from '../../inventario/store/inventario.store';
import { comprasMuestra, insumosMuestra, productosMuestra, proveedoresMuestra, recetasMuestra, usuariosMuestra } from '../data/datosMuestra';

interface DatosMuestraStore {
    fechaCarga: string | null;
    cargar: () => void;
}

export const useDatosMuestraStore = create<DatosMuestraStore>()(persist((set, get) => ({
    fechaCarga: null,
    cargar: () => {
        for (const permiso of ['USUARIOS', 'CONFIGURACION', 'MENU', 'COMPRAS', 'VER_COSTOS', 'RECETAS', 'MERMA', 'AJUSTAR_INVENTARIO'] as const) exigirPermiso(permiso);
        if (get().fechaCarga) return;
        const adminAntes = useAdminStore.getState();
        const catalogoAntes = useCatalogoStore.getState();
        const inventarioAntes = useInventarioStore.getState();
        // Los IDs de muestra nunca sustituyen registros ya existentes.
        const ids = [...usuariosMuestra, ...insumosMuestra, ...proveedoresMuestra, ...productosMuestra, ...recetasMuestra].map((d) => d.id);
        const existentes = [...adminAntes.usuarios, ...catalogoAntes.productos, ...catalogoAntes.categorias, ...catalogoAntes.modificadores,
            ...inventarioAntes.insumos, ...inventarioAntes.proveedores, ...inventarioAntes.recetas];
        if (existentes.some((d) => ids.includes(d.id) || ['muestra-categoria-bebidas', 'muestra-categoria-platillos', 'muestra-extra-queso'].includes(d.id))) {
            throw new Error('Ya existen registros con identificadores de muestra. Se conservó tu información sin cargar duplicados.');
        }
        try {
            usuariosMuestra.forEach((u) => useAdminStore.getState().guardarUsuario({ ...u }));
            const catalogo = useCatalogoStore.getState();
            const ultimoOrden = Math.max(0, ...catalogo.categorias.map((c) => c.orden));
            catalogo.guardarCategoria({ id: 'muestra-categoria-platillos', nombre: 'Platillos de muestra', activa: true, orden: ultimoOrden + 1 });
            catalogo.guardarCategoria({ id: 'muestra-categoria-bebidas', nombre: 'Bebidas de muestra', activa: true, orden: ultimoOrden + 2 });
            catalogo.guardarModificador({ id: 'muestra-extra-queso', nombre: 'Extra queso (muestra)', precio: 20, tipo: 'CANTIDAD', obligatorio: false, grupo: 'extras-muestra', activo: true });
            productosMuestra.forEach((p) => useCatalogoStore.getState().guardarProducto(structuredClone(p)));
            insumosMuestra.forEach((i) => useInventarioStore.getState().guardarInsumo({ ...i }));
            proveedoresMuestra.forEach((p) => useInventarioStore.getState().guardarProveedor({ ...p }));
            comprasMuestra.forEach((c) => useInventarioStore.getState().registrarCompra(structuredClone(c)));
            useInventarioStore.getState().importarRecetas(structuredClone(recetasMuestra));
            const inventario = useInventarioStore.getState();
            inventario.producir('muestra-receta-hamburguesa', 4, 'muestra-produccion-hamburguesas');
            inventario.producir('muestra-receta-papas', 3, 'muestra-produccion-papas');
            inventario.producir('muestra-receta-copa', 4, 'muestra-produccion-copas');
            inventario.producir('muestra-receta-botella', 1, 'muestra-produccion-botella');
            inventario.producir('muestra-receta-hamburguesa', 1, 'muestra-produccion-perdida');
            inventario.perderElaboracion('muestra-produccion-perdida', 'Muestra: hamburguesa quemada después de preparar.');
            inventario.registrarMerma({ insumoId: 'muestra-carne', cantidad: 150, unidad: 'G', motivo: 'Muestra: caducidad detectada durante la revisión.' });
            inventario.registrarMerma({ insumoId: 'muestra-vino', cantidad: 100, unidad: 'ML', motivo: 'Muestra: derrame durante el servicio de copas.' });
            for (const [id, fisico, motivo] of [
                ['muestra-vino', 7500, 'Muestra: conteo de 10 botellas equivalentes; diferencia de 50 ml por servicio.'],
                ['muestra-servilletas', 80, 'Muestra: conteo físico del paquete abierto.'],
            ] as const) {
                const actual = useInventarioStore.getState();
                const insumo = actual.insumos.find((i) => i.id === id)!;
                actual.ajustarConteo({ insumoId: id, fisico, unidad: insumo.unidadBase, motivo,
                    ultimoMovimientoId: saldoInsumo(insumo, actual.movimientos).ultimoMovimientoId });
            }
            set({ fechaCarga: new Date().toISOString() });
        } catch (error) {
            // La carga es síncrona: revierte solo los stores que toca si falla una validación.
            useAdminStore.setState(adminAntes);
            useCatalogoStore.setState(catalogoAntes);
            useInventarioStore.setState(inventarioAntes);
            throw error;
        }
    },
}), { name: 'nexo-pos-datos-muestra' }));
