import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { productosMock } from '../data/productos.mock';
import { categoriasMock } from '../data/categorias.mock';
import { modificadoresMock } from '../data/modificadores.mock';
import type { Producto } from '../types/producto.types';
import type { Categoria } from '../types/categoria.types';
import type { Modificador } from '../types/modificador.types';
import { exigirPermiso } from '../../administracion/store/admin.store';

interface CatalogoStore {
    productos: Producto[];
    categorias: Categoria[];
    modificadores: Modificador[];
    guardarProducto: (producto: Producto) => void;
    guardarCategoria: (categoria: Categoria) => void;
    guardarModificador: (modificador: Modificador) => void;
}
const validarNombre = (nombre: string) => {
    if (!nombre.trim() || nombre.trim().length > 100) throw new Error('El nombre es obligatorio y debe tener hasta 100 caracteres.');
};
const validarPrecio = (precio: number) => {
    if (!Number.isFinite(precio) || precio < 0 || precio > 99999999.99 || Math.abs(precio * 100 - Math.round(precio * 100)) > 0.00001) {
        throw new Error('El precio debe ser positivo o cero y tener hasta dos decimales.');
    }
};
const guardar = <T extends { id: string }>(lista: T[], valor: T): T[] => lista.some((v) => v.id === valor.id)
    ? lista.map((v) => v.id === valor.id ? valor : v) : [...lista, valor];

export const useCatalogoStore = create<CatalogoStore>()(persist((set, get) => ({
    productos: productosMock,
    categorias: categoriasMock,
    modificadores: modificadoresMock,
    guardarProducto: (producto) => {
        exigirPermiso('MENU');
        validarNombre(producto.nombre); validarPrecio(producto.precio);
        const imagenUrl = producto.imagenUrl?.trim();
        if (imagenUrl) {
            let valida = false;
            try {
                const url = new URL(imagenUrl, 'https://nexo.local');
                valida = (imagenUrl.startsWith('/') && !imagenUrl.startsWith('//') || /^https?:\/\//i.test(imagenUrl))
                    && ['http:', 'https:'].includes(url.protocol) && imagenUrl.length <= 2048;
            } catch { /* El mensaje de validación se muestra debajo. */ }
            if (!valida) throw new Error('La imagen debe usar una URL http/https o una ruta local que comience con /.');
        }
        if (!get().categorias.some((c) => c.id === producto.categoriaId)) throw new Error('Selecciona una categoría existente.');
        if (producto.modificadoresIds.some((id) => !get().modificadores.some((m) => m.id === id))) throw new Error('Selecciona modificadores existentes.');
        if (!['NORMAL', 'POR_PESO', 'COMBO', 'BUFFET'].includes(producto.tipo)
            || !['COCINA', 'BARRA', 'POSTRES', 'CAFETERIA'].includes(producto.estacionDestino)) throw new Error('Selecciona un tipo y estación válidos.');
        if (!Number.isInteger(producto.tiempoPreparacionMinutos) || producto.tiempoPreparacionMinutos < 0) throw new Error('El tiempo debe ser un número entero mayor o igual a cero.');
        set((s) => ({ productos: guardar(s.productos, { ...producto, nombre: producto.nombre.trim(), imagenUrl: imagenUrl || undefined }) }));
    },
    guardarCategoria: (categoria) => {
        exigirPermiso('MENU');
        validarNombre(categoria.nombre);
        if (!Number.isInteger(categoria.orden) || categoria.orden < 0) throw new Error('El orden debe ser un entero mayor o igual a cero.');
        set((s) => ({ categorias: guardar(s.categorias, { ...categoria, nombre: categoria.nombre.trim() }) }));
    },
    guardarModificador: (modificador) => {
        exigirPermiso('MENU');
        validarNombre(modificador.nombre); validarPrecio(modificador.precio);
        if (!modificador.grupo.trim()) throw new Error('Indica el grupo del modificador.');
        if (!['CHECKBOX', 'RADIO', 'CANTIDAD'].includes(modificador.tipo)) throw new Error('Tipo de modificador inválido.');
        set((s) => ({ modificadores: guardar(s.modificadores, { ...modificador, nombre: modificador.nombre.trim(), grupo: modificador.grupo.trim() }) }));
    },
}), { name: 'nexo-pos-catalogo' }));
