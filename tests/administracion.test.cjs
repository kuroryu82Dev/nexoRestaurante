const fs = require('node:fs');
const ts = require('typescript');
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require.extensions['.ts'] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    module._compile(outputText, filename);
};
const storage = new Map();
global.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
global.window = { localStorage: global.localStorage };
const { useAdminStore, tienePermiso } = require('../src/modules/administracion/store/admin.store.ts');
const { useInventarioStore, saldoInsumo, costearReceta } = require('../src/modules/inventario/store/inventario.store.ts');
const { convertir, desglosarReceta } = require('../src/modules/inventario/utils/costos.ts');
const { useCatalogoStore } = require('../src/modules/catalogo/store/catalogo.store.ts');
const { useOrdenStore } = require('../src/modules/ordenes/store/orden.store.ts');
const { useCajaStore } = require('../src/modules/caja/store/caja.store.ts');
const { useDatosMuestraStore } = require('../src/modules/administracion/store/datosMuestra.store.ts');
const { resumirInsumos, normalizarBusqueda } = require('../src/modules/inventario/utils/listadoInsumos.ts');
const inv = () => useInventarioStore.getState();
const admin = () => useAdminStore.getState();
const ordenes = () => useOrdenStore.getState();
const producto = () => useCatalogoStore.getState().productos[0];
const saldo = (id) => saldoInsumo(inv().insumos.find((i) => i.id === id), inv().movimientos);
beforeEach(() => {
    storage.clear();
    for (const store of [useAdminStore, useInventarioStore, useCatalogoStore, useOrdenStore, useCajaStore, useDatosMuestraStore]) store.setState(store.getInitialState());
});
function carne() {
    inv().guardarInsumo({ id: 'carne', nombre: 'Carne', categoria: 'Carnes', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 200, rendimientoPorcentaje: 80, minimo: 1000, activo: true });
    inv().guardarProveedor({ id: 'proveedor', nombre: 'Proveedor', contacto: '', telefono: '', activo: true });
    inv().registrarCompra({ proveedorId: 'proveedor', documento: 'F-1', lineas: [{ insumoId: 'carne', presentaciones: 10, costoTotal: 2000 }] });
}
function receta(cambios = {}) {
    return { id: 'receta', nombre: 'Platillo', destino: 'PRODUCTO', destinoId: producto().id, rendimiento: 1, unidadRendimiento: 'PZA', ingredientes: [{ tipo: 'INSUMO', referenciaId: 'carne', cantidad: 180, unidad: 'G' }], instrucciones: '', costoObjetivoPorcentaje: 30, activa: true, version: 1, ...cambios };
}
function crearOrden(cantidad = 1) {
    const orden = ordenes().crearOrden({ tipo: 'PARA_LLEVAR', cantidadComensales: 1 });
    ordenes().agregarProducto({ comensalId: orden.comensales[0].id, producto: producto(), cantidad, modificadores: [], observaciones: '' });
    return ordenes().obtenerOrdenActiva();
}
function pagar(orden) {
    const caja = useCajaStore.getState(); const cuenta = caja.generarCuentaCompleta(orden);
    return caja.registrarPago({ cuentaId: cuenta.id, metodoPago: 'EFECTIVO', canalCobro: 'CAJA', efectivoRecibido: cuenta.total, propina: { modo: 'MONTO', valorCapturado: 0, importeCalculado: 0 } });
}

test('usuarios, roles y permisos locales persisten y los inactivos no pueden seleccionarse', async () => {
    admin().guardarUsuario({ id: 'ana', nombre: 'Ana', correo: ' ANA@LOCAL.MX ', rolId: 'almacen', activo: true });
    admin().seleccionarUsuario('ana');
    assert.equal(tienePermiso('COMPRAS'), true);
    assert.equal(tienePermiso('USUARIOS'), false);
    assert.throws(() => admin().guardarUsuario({ id: 'otro', nombre: 'Otro', correo: '', rolId: 'administrador', activo: true }), /permiso/);
    assert.throws(() => inv().guardarInsumo({}), /permiso/);
    await useAdminStore.persist.rehydrate();
    assert.equal(admin().usuarioActivoId, 'ana');
    admin().seleccionarUsuario('admin-local');
    admin().guardarUsuario({ ...admin().usuarios.find((u) => u.id === 'ana'), activo: false });
    assert.throws(() => admin().seleccionarUsuario('ana'), /activo/);
});

test('protege administrador y valida dependencias y duplicados de roles y usuarios', () => {
    assert.throws(() => admin().guardarUsuario({ ...admin().usuarios[0], activo: false }), /acceso/);
    assert.throws(() => admin().guardarRol({ id: 'nuevo', nombre: 'Compras', permisos: ['COMPRAS'] }), /costos/);
    assert.throws(() => admin().guardarRol({ id: 'nuevo', nombre: 'Compras', permisos: ['COMPRAS', 'VER_COSTOS'] }), /inventario/);
    admin().guardarRol({ id: 'nuevo', nombre: 'Compras', permisos: ['INVENTARIO', 'COMPRAS', 'VER_COSTOS'] });
    admin().guardarUsuario({ id: 'u1', nombre: 'Uno', correo: 'uno@test.mx', rolId: 'nuevo', activo: true });
    assert.throws(() => admin().guardarUsuario({ id: 'u2', nombre: 'Dos', correo: 'UNO@test.mx', rolId: 'mesero', activo: true }), /correo/);
    admin().guardarRol({ id: 'administrador', nombre: 'Administrador', permisos: [] });
    assert.equal(tienePermiso('USUARIOS'), true);
});

test('compras convierten presentaciones, promedian costos y conservan costo histórico', () => {
    carne();
    assert.equal(saldo('carne').existencia, 10000);
    assert.equal(saldo('carne').costoPromedio, 0.2);
    inv().registrarCompra({ proveedorId: 'proveedor', documento: 'F-2', lineas: [{ insumoId: 'carne', presentaciones: 10, costoTotal: 3000 }] });
    assert.equal(saldo('carne').costoPromedio, 0.25);
    assert.equal(inv().movimientos[0].costoUnitario, 0.2);
    assert.equal(inv().compras[1].total, 3000);
    assert.throws(() => inv().registrarCompra({ proveedorId: 'proveedor', documento: 'F-2', lineas: [{ insumoId: 'carne', presentaciones: 1, costoTotal: 200 }] }), /documento/);
});

test('compra inválida no aplica parcialmente renglones ni cambia existencias', () => {
    carne(); const antes = inv().movimientos.length;
    assert.throws(() => inv().registrarCompra({ proveedorId: 'proveedor', documento: 'error', lineas: [{ insumoId: 'carne', presentaciones: 1, costoTotal: 200 }, { insumoId: 'inexistente', presentaciones: 1, costoTotal: 100 }] }));
    assert.equal(inv().movimientos.length, antes);
    assert.equal(saldo('carne').existencia, 10000);
    assert.equal(inv().compras.length, 1);
});

test('costeo incluye rendimiento y desechables, y calcula precio por costo objetivo', () => {
    carne();
    inv().guardarInsumo({ id: 'empaque', nombre: 'Empaque', categoria: 'Desechables', unidadBase: 'PZA', presentacionCompra: 'Caja', contenidoCompra: 100, unidadCompra: 'PZA', costoReferencia: 50, rendimientoPorcentaje: 100, minimo: 10, activo: true });
    const r = receta({ ingredientes: [...receta().ingredientes, { tipo: 'INSUMO', referenciaId: 'empaque', cantidad: 1, unidad: 'PZA' }] });
    inv().guardarReceta(r);
    const costo = costearReceta(inv().recetas[0]);
    assert.equal(costo.costoUnidad, 45.5);
    assert.equal(costo.precioSugerido, 151.67);
    const detalle = desglosarReceta(r.id, 1, inv().recetas, inv().insumos);
    assert.equal(detalle[0].cantidad, 225);
    assert.equal(detalle[0].mermaEsperada, 45);
});

test('preparaciones intermedias convierten rendimiento y evitan ciclos al importar', () => {
    carne();
    const preparacion = receta({ id: 'preparacion', destino: 'PREPARACION', destinoId: '', nombre: 'Mezcla', rendimiento: 1, unidadRendimiento: 'KG', ingredientes: [{ tipo: 'INSUMO', referenciaId: 'carne', cantidad: 1, unidad: 'KG' }] });
    inv().guardarReceta(preparacion);
    inv().guardarReceta(receta({ ingredientes: [{ tipo: 'RECETA', referenciaId: 'preparacion', cantidad: 100, unidad: 'G' }] }));
    assert.equal(costearReceta(inv().recetas.find((r) => r.id === 'receta')).costoUnidad, 25);
    const antes = inv().recetas;
    assert.throws(() => inv().importarRecetas([
        { ...preparacion, id: 'a', ingredientes: [{ tipo: 'RECETA', referenciaId: 'b', cantidad: 1, unidad: 'G' }] },
        { ...preparacion, id: 'b', ingredientes: [{ tipo: 'RECETA', referenciaId: 'a', cantidad: 1, unidad: 'G' }] },
    ]), /circular/);
    assert.equal(inv().recetas, antes);
});

test('recetas rechazan unidades incompatibles, importación incompleta y vínculos duplicados', () => {
    carne();
    assert.throws(() => convertir(1, 'L', 'G'), /convertir/);
    assert.throws(() => inv().guardarReceta(receta({ ingredientes: [{ tipo: 'INSUMO', referenciaId: 'carne', cantidad: 1, unidad: 'L' }] })), /convertir/);
    assert.throws(() => inv().importarRecetas([receta(), { id: 'incompleta' }]));
    assert.throws(() => inv().importarRecetas([null]), /objeto/);
    assert.equal(inv().recetas.length, 0);
    inv().guardarReceta(receta());
    assert.throws(() => inv().guardarReceta(receta({ id: 'duplicada' })), /Ya existe/);
    assert.throws(() => inv().guardarInsumo({ ...inv().insumos[0], unidadBase: 'ML', unidadCompra: 'ML' }), /unidad base/);
});

test('producción es idempotente y existencia insuficiente no aplica consumos parciales', () => {
    carne(); inv().guardarReceta(receta());
    inv().producir('receta', 2, 'produccion-1');
    inv().producir('receta', 2, 'produccion-1');
    assert.equal(saldo('carne').existencia, 9550);
    assert.equal(inv().consumos.length, 1);
    const antes = inv().movimientos.length;
    assert.throws(() => inv().consumir([{ referencia: 'p2', descripcion: 'Prueba', recetas: [{ recetaId: 'receta', cantidad: 1 }] }, { referencia: 'p3', descripcion: 'Demasiado', recetas: [{ recetaId: 'receta', cantidad: 100 }] }]), /insuficiente/);
    assert.equal(inv().movimientos.length, antes);
    assert.equal(saldo('carne').existencia, 9550);
});

test('preparar y cobrar descuentan una vez y conservan la versión y costo de receta usados', () => {
    carne(); inv().guardarReceta(receta());
    const orden = crearOrden(2); const id = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO');
    assert.equal(saldo('carne').existencia, 9550);
    inv().guardarReceta(receta({ ingredientes: [{ tipo: 'INSUMO', referenciaId: 'carne', cantidad: 250, unidad: 'G' }] }));
    const pago = pagar(ordenes().obtenerOrdenActiva());
    assert.equal(saldo('carne').existencia, 9550);
    assert.equal(inv().consumos.length, 1);
    assert.equal(inv().consumos[0].recetas[0].version, 1);
    assert.equal(inv().consumos[0].costo, 90);
    assert.equal(pago.usuarioId, 'admin-local');
});

test('cancelación posterior a preparación registra pérdida sin descontar otra vez', () => {
    carne(); inv().guardarReceta(receta());
    const orden = crearOrden(); const id = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO');
    ordenes().cancelarProducto({ comensalId: orden.comensales[0].id, productoOrdenId: id, motivo: 'Platillo quemado' });
    assert.equal(saldo('carne').existencia, 9775);
    assert.equal(inv().perdidas.length, 1);
    assert.equal(inv().perdidas[0].costo, 45);
    inv().perderElaboracion(id, 'Intento repetido');
    assert.equal(inv().perdidas.length, 1);
});

test('pago antes de cocinar consume y la preparación posterior no duplica el movimiento', () => {
    carne(); inv().guardarReceta(receta());
    const orden = crearOrden(); const id = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    pagar(orden);
    ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO');
    assert.equal(saldo('carne').existencia, 9775);
    assert.equal(inv().consumos.length, 1);
});

test('mermas requieren motivo, no permiten negativos y conservan responsable', () => {
    carne();
    assert.throws(() => inv().registrarMerma({ insumoId: 'carne', cantidad: 1, unidad: 'KG', motivo: '' }), /motivo/);
    assert.throws(() => inv().registrarMerma({ insumoId: 'carne', cantidad: 11, unidad: 'KG', motivo: 'Exceso' }), /insuficiente/);
    inv().registrarMerma({ insumoId: 'carne', cantidad: 1, unidad: 'KG', motivo: 'Caducidad' });
    assert.equal(saldo('carne').existencia, 9000);
    assert.equal(inv().movimientos.at(-1).usuarioNombre, 'Administrador');
    assert.equal(inv().movimientos.at(-1).costoMovimiento, 200);
});

test('vino controla copas, botellas y ajuste físico con motivo sin borrar movimientos', async () => {
    inv().guardarInsumo({ id: 'vino', nombre: 'Vino', categoria: 'Vinos', unidadBase: 'ML', presentacionCompra: 'Botella', contenidoCompra: 750, unidadCompra: 'ML', costoReferencia: 150, rendimientoPorcentaje: 100, minimo: 750, activo: true, medidaCopa: 150 });
    inv().guardarProveedor({ id: 'vinos', nombre: 'Bodega', contacto: '', telefono: '', activo: true });
    inv().registrarCompra({ proveedorId: 'vinos', documento: 'V1', lineas: [{ insumoId: 'vino', presentaciones: 6, costoTotal: 900 }] });
    inv().guardarReceta(receta({ ingredientes: [{ tipo: 'INSUMO', referenciaId: 'vino', cantidad: 150, unidad: 'ML' }] }));
    assert.equal(costearReceta(inv().recetas[0]).costoUnidad, 30);
    inv().producir('receta', 1, 'copa-1');
    assert.equal(saldo('vino').existencia, 4350);
    const anterior = saldo('vino');
    inv().ajustarConteo({ insumoId: 'vino', fisico: 5 * 750 + 400, unidad: 'ML', motivo: 'Diferencia de servicio de copas', ultimoMovimientoId: anterior.ultimoMovimientoId });
    assert.equal(inv().movimientos.at(-1).cantidad, -200);
    assert.equal(inv().movimientos.at(-1).saldoPosterior, 4150);
    await useInventarioStore.persist.rehydrate();
    assert.equal(saldo('vino').existencia, 4150);
    assert.equal(inv().movimientos.length, 3);
});

test('conteo detecta movimiento posterior y no sobrescribe una existencia nueva', () => {
    carne(); const anterior = saldo('carne');
    inv().registrarMerma({ insumoId: 'carne', cantidad: 100, unidad: 'G', motivo: 'Limpieza extraordinaria' });
    assert.throws(() => inv().ajustarConteo({ insumoId: 'carne', fisico: 9500, unidad: 'G', motivo: 'Conteo', ultimoMovimientoId: anterior.ultimoMovimientoId }), /cambió/);
    assert.equal(saldo('carne').existencia, 9900);
});

test('recetas de extras se suman al consumo de la porción con sus cantidades elegidas', () => {
    carne(); inv().guardarReceta(receta());
    const modificador = useCatalogoStore.getState().modificadores[0];
    inv().guardarReceta(receta({ id: 'extra', nombre: 'Extra', destino: 'MODIFICADOR', destinoId: modificador.id,
        ingredientes: [{ tipo: 'INSUMO', referenciaId: 'carne', cantidad: 20, unidad: 'G' }] }));
    const orden = ordenes().crearOrden({ tipo: 'PARA_LLEVAR', cantidadComensales: 1 });
    ordenes().agregarProducto({ comensalId: orden.comensales[0].id, producto: producto(), cantidad: 1,
        modificadores: [{ modificadorId: modificador.id, nombre: modificador.nombre, cantidad: 2, precioUnitario: 10, subtotal: 20 }], observaciones: '' });
    ordenes().enviarACocina(orden.id);
    const id = ordenes().obtenerOrdenActiva().comensales[0].productos[0].id;
    ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO');
    assert.equal(saldo('carne').existencia, 9725);
    assert.equal(inv().consumos[0].recetas.length, 2);
    assert.equal(inv().consumos[0].detalle.length, 1);
});

test('existencia insuficiente impide preparar y cobrar sin registrar dinero ni consumo parcial', () => {
    carne(); inv().guardarReceta(receta());
    const orden = crearOrden(100); const id = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    assert.throws(() => ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO'), /insuficiente/);
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[0].estado, 'ENVIADO_COCINA');
    assert.throws(() => pagar(ordenes().obtenerOrdenActiva()), /insuficiente/);
    assert.equal(useCajaStore.getState().cuentas[0].pagos.length, 0);
    assert.equal(saldo('carne').existencia, 10000);
    assert.equal(inv().consumos.length, 0);
});

test('cancelación antes de preparar no descuenta ingredientes ni registra pérdida', () => {
    carne(); inv().guardarReceta(receta());
    const orden = crearOrden(); const id = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    ordenes().cancelarProducto({ comensalId: orden.comensales[0].id, productoOrdenId: id, motivo: 'El cliente cambió su pedido' });
    assert.equal(saldo('carne').existencia, 10000);
    assert.equal(inv().consumos.length, 0);
    assert.equal(inv().perdidas.length, 0);
});

test('muestras cargan todas las pantallas con costos, movimientos y vino consistentes', async () => {
    useDatosMuestraStore.getState().cargar();
    assert.equal(admin().usuarios.length, 6);
    assert.equal(inv().insumos.length, 11);
    assert.equal(inv().proveedores.length, 3);
    assert.equal(inv().compras.length, 3);
    assert.equal(inv().recetas.length, 6);
    assert.equal(inv().consumos.length, 5);
    assert.equal(inv().perdidas.length, 1);
    assert.equal(saldo('muestra-vino').existencia, 7500);
    assert.equal(saldo('muestra-servilletas').existencia, 80);
    for (const tipo of ['COMPRA', 'CONSUMO', 'MERMA', 'AJUSTE']) assert.ok(inv().movimientos.some((m) => m.tipo === tipo));
    for (const r of inv().recetas) assert.ok(costearReceta(r).costoUnidad > 0);
    assert.equal(costearReceta(inv().recetas.find((r) => r.id === 'muestra-receta-copa')).costoUnidad, 36);
    assert.equal(admin().usuarioActivoId, 'admin-local');
    const fecha = useDatosMuestraStore.getState().fechaCarga;
    await useDatosMuestraStore.persist.rehydrate();
    await useInventarioStore.persist.rehydrate();
    assert.equal(useDatosMuestraStore.getState().fechaCarga, fecha);
    assert.equal(saldo('muestra-vino').existencia, 7500);
});

test('muestras no se duplican ni reemplazan ejemplos que el usuario ya editó', () => {
    useDatosMuestraStore.getState().cargar();
    const insumo = inv().insumos.find((i) => i.id === 'muestra-vino');
    inv().guardarInsumo({ ...insumo, nombre: 'Vino personalizado' });
    const antes = inv(); const fecha = useDatosMuestraStore.getState().fechaCarga;
    useDatosMuestraStore.getState().cargar();
    assert.equal(inv(), antes);
    assert.equal(inv().insumos.find((i) => i.id === insumo.id).nombre, 'Vino personalizado');
    assert.equal(useDatosMuestraStore.getState().fechaCarga, fecha);
});

test('muestras preservan compras reales, usuarios, menú, recetas y configuración existentes', () => {
    carne(); inv().guardarReceta(receta());
    admin().guardarConfiguracion({ ...admin().configuracion, nombre: 'Mi restaurante', sucursal: 'Mi sucursal' });
    const productoReal = producto();
    useCatalogoStore.getState().guardarProducto({ ...productoReal, precio: 199 });
    const compraReal = inv().compras[0];
    const recetaReal = inv().recetas[0];
    useDatosMuestraStore.getState().cargar();
    assert.equal(inv().compras[0], compraReal);
    assert.equal(inv().recetas.find((r) => r.id === recetaReal.id), recetaReal);
    assert.equal(saldo('carne').existencia, 10000);
    assert.equal(admin().configuracion.nombre, 'Mi restaurante');
    assert.equal(admin().configuracion.sucursal, 'Mi sucursal');
    assert.equal(useCatalogoStore.getState().productos.find((p) => p.id === productoReal.id).precio, 199);
    assert.ok(inv().recetas.filter((r) => r.id.startsWith('muestra-') && r.destino !== 'PREPARACION').every((r) => r.destinoId.startsWith('muestra-')));
});

test('si falla una validación se revierte la carga completa de muestras', () => {
    inv().guardarProveedor({ id: 'proveedor-propio', nombre: 'Abastos del Campo (muestra)', contacto: '', telefono: '', activo: true });
    const antes = { admin: admin(), inventario: inv(), catalogo: useCatalogoStore.getState() };
    assert.throws(() => useDatosMuestraStore.getState().cargar(), /proveedor/);
    assert.deepEqual(admin(), antes.admin);
    assert.deepEqual(inv(), antes.inventario);
    assert.deepEqual(useCatalogoStore.getState(), antes.catalogo);
    assert.equal(useDatosMuestraStore.getState().fechaCarga, null);
});

test('identificadores existentes y perfiles sin permiso no pueden sobrescribirse al cargar muestras', () => {
    inv().guardarInsumo({ id: 'muestra-carne', nombre: 'Insumo propio', categoria: 'Otros', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 100, rendimientoPorcentaje: 100, minimo: 0, activo: true });
    assert.throws(() => useDatosMuestraStore.getState().cargar(), /identificadores/);
    assert.equal(inv().insumos[0].nombre, 'Insumo propio');
    admin().guardarUsuario({ id: 'mesero-prueba', nombre: 'Mesero', correo: '', rolId: 'mesero', activo: true });
    admin().seleccionarUsuario('mesero-prueba');
    assert.throws(() => useDatosMuestraStore.getState().cargar(), /permiso/);
    assert.equal(inv().compras.length, 0);
});

test('imagen opcional del producto persiste y rechaza protocolos incompatibles', async () => {
    const original = producto();
    useCatalogoStore.getState().guardarProducto({ ...original, imagenUrl: ' /imagenes/hamburguesa.jpg ' });
    await useCatalogoStore.persist.rehydrate();
    assert.equal(producto().imagenUrl, '/imagenes/hamburguesa.jpg');
    for (const imagenUrl of ['javascript:alert(1)', 'data:image/svg+xml,test', 'ftp://example.com/foto.jpg', '//example.com/foto.jpg', 'foto.jpg']) {
        assert.throws(() => useCatalogoStore.getState().guardarProducto({ ...original, imagenUrl }), /imagen/);
        assert.equal(producto().imagenUrl, '/imagenes/hamburguesa.jpg');
    }
    useCatalogoStore.getState().guardarProducto({ ...original, imagenUrl: 'https://example.com/foto.jpg' });
    assert.equal(producto().imagenUrl, 'https://example.com/foto.jpg');
    useCatalogoStore.getState().guardarProducto({ ...original, imagenUrl: '' });
    assert.equal(producto().imagenUrl, undefined);
});

test('códigos de insumos se normalizan, persisten y no pueden duplicarse', async () => {
    carne();
    inv().guardarInsumo({ ...inv().insumos[0], codigo: ' carne-001 ' });
    await useInventarioStore.persist.rehydrate();
    assert.equal(inv().insumos[0].codigo, 'CARNE-001');
    assert.throws(() => inv().guardarInsumo({ ...inv().insumos[0], id: 'otro', nombre: 'Otro', codigo: 'carne-001' }), /código/);
    assert.throws(() => inv().guardarInsumo({ ...inv().insumos[0], codigo: 'CON ESPACIOS' }), /código/);
    assert.equal(inv().insumos.length, 1);
    assert.equal(inv().insumos[0].codigo, 'CARNE-001');
});

test('resumen de insumos usa el último saldo, distingue estados y mantiene las unidades y costos', () => {
    useDatosMuestraStore.getState().cargar();
    inv().guardarInsumo({ ...inv().insumos.find((i) => i.id === 'muestra-pan'), id: 'inactivo', nombre: 'Inactivo', activo: false });
    inv().guardarInsumo({ ...inv().insumos.find((i) => i.id === 'muestra-pan'), id: 'sin-stock', nombre: 'Sin stock', activo: true });
    const filas = resumirInsumos(inv().insumos, inv().movimientos);
    assert.equal(filas.find((f) => f.insumo.id === 'muestra-vino').existencia, 7500);
    assert.equal(filas.find((f) => f.insumo.id === 'muestra-vino').costoPromedio, 0.24);
    assert.equal(filas.find((f) => f.insumo.id === 'muestra-servilletas').estado, 'BAJO');
    assert.equal(filas.find((f) => f.insumo.id === 'inactivo').estado, 'INACTIVO');
    assert.equal(filas.find((f) => f.insumo.id === 'sin-stock').estado, 'AGOTADO');
    assert.equal(filas.find((f) => f.insumo.id === 'sin-stock').costoPromedio, 8);
    assert.equal(normalizarBusqueda('  LÁCTEOS  '), 'lacteos');
});
