import type { Usuario } from '../types/admin.types';
import type { Insumo, Proveedor, Receta, Ingrediente } from '../../inventario/types/inventario.types';
import type { Producto } from '../../catalogo/types/producto.types';

export const usuariosMuestra: Usuario[] = [
    { id: 'muestra-usuario-caja', nombre: 'Laura Gómez (muestra)', correo: 'laura@restaurante.example', rolId: 'cajero', activo: true },
    { id: 'muestra-usuario-mesero', nombre: 'Diego Pérez (muestra)', correo: 'diego@restaurante.example', rolId: 'mesero', activo: true },
    { id: 'muestra-usuario-cocina', nombre: 'Sofía Torres (muestra)', correo: 'sofia@restaurante.example', rolId: 'cocina', activo: true },
    { id: 'muestra-usuario-almacen', nombre: 'Andrés Ruiz (muestra)', correo: 'andres@restaurante.example', rolId: 'almacen', activo: true },
    { id: 'muestra-usuario-inactivo', nombre: 'Personal anterior (muestra)', correo: 'anterior@restaurante.example', rolId: 'mesero', activo: false },
];

export const insumosMuestra: Insumo[] = [
    { id: 'muestra-carne', nombre: 'Carne molida (muestra)', categoria: 'Carnes', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 180, rendimientoPorcentaje: 85, minimo: 3000, activo: true },
    { id: 'muestra-pan', nombre: 'Pan de hamburguesa (muestra)', categoria: 'Panadería', unidadBase: 'PZA', presentacionCompra: 'Bolsa', contenidoCompra: 20, unidadCompra: 'PZA', costoReferencia: 160, rendimientoPorcentaje: 100, minimo: 20, activo: true },
    { id: 'muestra-queso', nombre: 'Queso cheddar (muestra)', categoria: 'Lácteos', unidadBase: 'G', presentacionCompra: 'Paquete', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 140, rendimientoPorcentaje: 100, minimo: 1000, activo: true },
    { id: 'muestra-jitomate', nombre: 'Jitomate (muestra)', categoria: 'Verduras', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 24, rendimientoPorcentaje: 90, minimo: 2000, activo: true },
    { id: 'muestra-lechuga', nombre: 'Lechuga (muestra)', categoria: 'Verduras', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 30, rendimientoPorcentaje: 75, minimo: 4000, activo: true },
    { id: 'muestra-papas', nombre: 'Papa para freír (muestra)', categoria: 'Verduras', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 35, rendimientoPorcentaje: 90, minimo: 2000, activo: true },
    { id: 'muestra-aceite', nombre: 'Aceite vegetal (muestra)', categoria: 'Abarrotes', unidadBase: 'ML', presentacionCompra: 'Botella', contenidoCompra: 1, unidadCompra: 'L', costoReferencia: 42, rendimientoPorcentaje: 100, minimo: 1000, activo: true },
    { id: 'muestra-agua', nombre: 'Agua purificada (muestra)', categoria: 'Bebidas', unidadBase: 'ML', presentacionCompra: 'Botella', contenidoCompra: 1, unidadCompra: 'L', costoReferencia: 12, rendimientoPorcentaje: 100, minimo: 2000, activo: true },
    { id: 'muestra-empaque', nombre: 'Empaque para llevar (muestra)', categoria: 'Desechables', unidadBase: 'PZA', presentacionCompra: 'Paquete', contenidoCompra: 50, unidadCompra: 'PZA', costoReferencia: 110, rendimientoPorcentaje: 100, minimo: 50, activo: true },
    { id: 'muestra-servilletas', nombre: 'Servilletas (muestra)', categoria: 'Desechables', unidadBase: 'PZA', presentacionCompra: 'Paquete', contenidoCompra: 100, unidadCompra: 'PZA', costoReferencia: 22, rendimientoPorcentaje: 100, minimo: 100, activo: true },
    { id: 'muestra-vino', nombre: 'Vino tinto de la casa (muestra)', categoria: 'Vinos', unidadBase: 'ML', presentacionCompra: 'Botella', contenidoCompra: 750, unidadCompra: 'ML', costoReferencia: 180, rendimientoPorcentaje: 100, minimo: 1500, medidaCopa: 150, activo: true },
];

export const proveedoresMuestra: Proveedor[] = [
    { id: 'muestra-proveedor-frescos', nombre: 'Abastos del Campo (muestra)', contacto: 'Compras de frescos', telefono: '', activo: true },
    { id: 'muestra-proveedor-empaques', nombre: 'Empaques del Centro (muestra)', contacto: 'Atención a restaurantes', telefono: '', activo: true },
    { id: 'muestra-proveedor-vinos', nombre: 'Bodega de la Casa (muestra)', contacto: 'Distribución de vinos', telefono: '', activo: true },
];

const producto = (id: string, nombre: string, precio: number, bebida = false): Producto => ({
    id, nombre, precio, categoriaId: bebida ? 'muestra-categoria-bebidas' : 'muestra-categoria-platillos',
    tipo: 'NORMAL', estacionDestino: bebida ? 'BARRA' : 'COCINA',
    modificadoresIds: id === 'muestra-producto-hamburguesa' ? ['muestra-extra-queso'] : [],
    activo: true, disponible: true, controlaInventario: true, requiereComanda: true, tiempoPreparacionMinutos: bebida ? 1 : 15,
});
export const productosMuestra: Producto[] = [
    producto('muestra-producto-hamburguesa', 'Hamburguesa de la casa (muestra)', 185),
    producto('muestra-producto-papas', 'Papas para llevar (muestra)', 80),
    producto('muestra-producto-copa', 'Copa de vino (muestra)', 120, true),
    producto('muestra-producto-botella', 'Botella de vino (muestra)', 580, true),
];

const ingrediente = (id: string, cantidad: number, unidad: Ingrediente['unidad']): Ingrediente => ({ tipo: 'INSUMO', referenciaId: id, cantidad, unidad });
const receta = (id: string, nombre: string, destinoId: string, ingredientes: Ingrediente[]): Receta => ({
    id, nombre, destino: 'PRODUCTO', destinoId, rendimiento: 1, unidadRendimiento: 'PZA', ingredientes,
    instrucciones: 'Receta de muestra. Ajusta cantidades y procedimiento a tu operación.', costoObjetivoPorcentaje: 30, activa: true, version: 1,
});
export const recetasMuestra: Receta[] = [
    { ...receta('muestra-receta-salsa', 'Salsa de jitomate (muestra)', '', [ingrediente('muestra-jitomate', 800, 'G'), ingrediente('muestra-agua', 400, 'ML')]), destino: 'PREPARACION', rendimiento: 1, unidadRendimiento: 'L' },
    receta('muestra-receta-hamburguesa', 'Hamburguesa con empaque (muestra)', 'muestra-producto-hamburguesa', [
        ingrediente('muestra-carne', 180, 'G'), ingrediente('muestra-pan', 1, 'PZA'), ingrediente('muestra-queso', 30, 'G'),
        ingrediente('muestra-jitomate', 40, 'G'), ingrediente('muestra-lechuga', 20, 'G'), ingrediente('muestra-empaque', 1, 'PZA'),
        ingrediente('muestra-servilletas', 2, 'PZA'), { tipo: 'RECETA', referenciaId: 'muestra-receta-salsa', cantidad: 20, unidad: 'ML' },
    ]),
    receta('muestra-receta-papas', 'Papas con empaque (muestra)', 'muestra-producto-papas', [ingrediente('muestra-papas', 200, 'G'), ingrediente('muestra-aceite', 15, 'ML'), ingrediente('muestra-empaque', 1, 'PZA')]),
    receta('muestra-receta-copa', 'Copa de 150 ml (muestra)', 'muestra-producto-copa', [ingrediente('muestra-vino', 150, 'ML')]),
    receta('muestra-receta-botella', 'Botella de 750 ml (muestra)', 'muestra-producto-botella', [ingrediente('muestra-vino', 750, 'ML')]),
    { ...receta('muestra-receta-extra', 'Extra de queso (muestra)', 'muestra-extra-queso', [ingrediente('muestra-queso', 25, 'G')]), destino: 'MODIFICADOR' },
];

export const comprasMuestra = [
    { proveedorId: 'muestra-proveedor-frescos', documento: 'MUESTRA-FRESCOS-001', lineas: [
        { insumoId: 'muestra-carne', presentaciones: 12, costoTotal: 2160 }, { insumoId: 'muestra-pan', presentaciones: 5, costoTotal: 800 },
        { insumoId: 'muestra-queso', presentaciones: 5, costoTotal: 700 }, { insumoId: 'muestra-jitomate', presentaciones: 10, costoTotal: 240 },
        { insumoId: 'muestra-lechuga', presentaciones: 4, costoTotal: 120 }, { insumoId: 'muestra-papas', presentaciones: 8, costoTotal: 280 },
        { insumoId: 'muestra-aceite', presentaciones: 6, costoTotal: 252 }, { insumoId: 'muestra-agua', presentaciones: 24, costoTotal: 288 },
    ] },
    { proveedorId: 'muestra-proveedor-empaques', documento: 'MUESTRA-EMPAQUES-001', lineas: [
        { insumoId: 'muestra-empaque', presentaciones: 4, costoTotal: 440 }, { insumoId: 'muestra-servilletas', presentaciones: 1, costoTotal: 22 },
    ] },
    { proveedorId: 'muestra-proveedor-vinos', documento: 'MUESTRA-VINOS-001', lineas: [{ insumoId: 'muestra-vino', presentaciones: 12, costoTotal: 2160 }] },
];
