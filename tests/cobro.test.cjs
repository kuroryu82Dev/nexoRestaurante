// Compila los stores de TypeScript en memoria para usar el runner nativo de Node.
const fs = require('node:fs');
const ts = require('typescript');
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require.extensions['.ts'] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    module._compile(outputText, filename);
};
const storage = new Map();
global.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
};
global.window = { localStorage: global.localStorage };
const { useOrdenStore: ordenStore } = require('../src/modules/ordenes/store/orden.store.ts');
const { useMesaStore: mesaStore } = require('../src/modules/mesas/store/mesa.store.ts');
const { useCajaStore: cajaStore } = require('../src/modules/caja/store/caja.store.ts');
const caja = () => cajaStore.getState();
const ordenes = () => ordenStore.getState();
const sinPropina = { modo: 'MONTO', valorCapturado: 0, importeCalculado: 0 };
const producto = { id: 'p1', nombre: 'Comida', precio: 100, modificadoresIds: [] };
function preparar(importes = [100], tipo = 'COMER_AQUI') {
    const mesaId = tipo === 'COMER_AQUI' ? `mesa-${ordenes().ordenes.length + 1}` : undefined;
    mesaStore.setState({ mesas: mesaId ? [{ id: mesaId, estado: 'OCUPADA', comensales: importes.length, total: 0 }] : [] });
    const orden = ordenes().crearOrden({ tipo, mesaId, cantidadComensales: importes.length });
    importes.forEach((precio, i) => {
        if (precio > 0) ordenes().agregarProducto({ comensalId: orden.comensales[i].id,
            producto: { ...producto, precio }, cantidad: 1, modificadores: [], observaciones: '' });
    });
    return ordenes().obtenerOrdenActiva();
}
function pagar(cuenta, extras = {}) {
    return caja().registrarPago({ cuentaId: cuenta.id, metodoPago: 'EFECTIVO', canalCobro: 'CAJA',
        propina: sinPropina, efectivoRecibido: cuenta.total, ...extras });
}
beforeEach(() => {
    storage.clear();
    cajaStore.setState({ cuentas: [] });
    ordenStore.setState({ ordenes: [], ordenActivaId: null, comensalSeleccionadoId: null, consecutivos: { mesa: 0, paraLlevar: 0, delivery: 0 } });
    mesaStore.setState({ mesas: [] });
});

test('efectivo, propina porcentual, cambio, cierre y liberación persistidos', async () => {
    const orden = preparar([100]);
    const cuenta = caja().generarCuentaCompleta(orden);
    assert.equal(mesaStore.getState().mesas[0].estado, 'CUENTA');
    const pago = pagar(cuenta, { efectivoRecibido: 200, propina: { ...sinPropina, modo: 'PORCENTAJE', valorCapturado: 10 } });
    assert.equal(pago.total, 110); assert.equal(pago.propina, 10); assert.equal(pago.cambio, 90);
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
    assert.ok(ordenes().ordenes[0].fechaCierre);
    assert.equal(ordenes().ordenActivaId, null);
    assert.equal(mesaStore.getState().mesas[0].estado, 'LIBRE');
    const persistido = new Map(storage);
    assert.equal(JSON.parse(persistido.get('nexo-pos-caja')).state.cuentas[0].pagos.length, 1);
    cajaStore.setState({ cuentas: [] }); ordenStore.setState({ ordenes: [] }); mesaStore.setState({ mesas: [] });
    for (const [key, value] of persistido) storage.set(key, value);
    await cajaStore.persist.rehydrate(); await ordenStore.persist.rehydrate(); await mesaStore.persist.rehydrate();
    assert.equal(caja().cuentas[0].pagos.length, 1);
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
    assert.equal(mesaStore.getState().mesas[0].estado, 'LIBRE');
});
test('tarjeta cierra para llevar sin afectar mesas', () => {
    const cuenta = caja().generarCuentaCompleta(preparar([120], 'PARA_LLEVAR'));
    const pago = pagar(cuenta, { metodoPago: 'TARJETA', efectivoRecibido: undefined, referencia: 'ABC-123' });
    assert.equal(pago.importeTarjeta, 120); assert.equal(pago.cambio, 0); assert.equal(pago.referencia, 'ABC-123');
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
    assert.deepEqual(mesaStore.getState().mesas, []);
});
test('mixto calcula el cambio solo sobre el efectivo restante', () => {
    const cuenta = caja().generarCuentaCompleta(preparar([100]));
    const pago = pagar(cuenta, { metodoPago: 'MIXTO', importeTarjeta: 60, efectivoRecibido: 100,
        propina: { ...sinPropina, valorCapturado: 10 } });
    assert.equal(pago.total, 110); assert.equal(pago.importeTarjeta, 60); assert.equal(pago.cambio, 50);
});
test('rechaza efectivo insuficiente, valores inválidos y mezcla inválida sin registrar pagos', () => {
    const cuenta = caja().generarCuentaCompleta(preparar());
    for (const extras of [{ efectivoRecibido: 99.99 }, { efectivoRecibido: NaN }, { efectivoRecibido: -5 },
        { propina: { ...sinPropina, valorCapturado: -1 } }, { propina: { ...sinPropina, valorCapturado: Infinity } },
        { metodoPago: 'MIXTO', importeTarjeta: 100 }, { metodoPago: 'MIXTO', importeTarjeta: 0 },
        { metodoPago: 'MIXTO', importeTarjeta: 30, efectivoRecibido: 69.99 }]) assert.throws(() => pagar(cuenta, extras));
    assert.equal(caja().cuentas[0].pagos.length, 0);
    assert.equal(ordenes().ordenes[0].estado, 'CUENTA');
});
test('doble confirmación no duplica un pago', () => {
    const cuenta = caja().generarCuentaCompleta(preparar());
    pagar(cuenta); assert.throws(() => pagar(cuenta)); assert.equal(caja().cuentas[0].pagos.length, 1);
});
test('por comensal omite consumos vacíos y espera al último pago para liberar', () => {
    const orden = preparar([100, 50, 0]);
    const cuentas = caja().generarCuentasPorComensal(orden);
    assert.equal(cuentas.length, 2);
    pagar(cuentas[0]);
    assert.equal(ordenes().ordenes[0].estado, 'CUENTA');
    assert.equal(mesaStore.getState().mesas[0].estado, 'CUENTA');
    assert.equal(caja().puedeCambiarTipoCuenta(orden.id), false);
    assert.throws(() => caja().cancelarCuentasPendientesPorOrden(orden.id));
    assert.equal(caja().reemplazarCuentasPorCuentaCompleta(orden), null);
    pagar(cuentas[1]);
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
    assert.equal(mesaStore.getState().mesas[0].estado, 'LIBRE');
});
test('reemplazo conserva trazabilidad y excluye cuentas anteriores del saldo', () => {
    const orden = preparar([100, 50]);
    const anteriores = caja().generarCuentasPorComensal(orden);
    const nueva = caja().reemplazarCuentasPorCuentaCompleta(orden);
    assert.equal(nueva.total, 150);
    assert.deepEqual(caja().obtenerEstadoCobranzaOrden(orden.id), { totalCuentas: 1, cuentasPagadas: 0, cuentasPendientes: 1 });
    assert.equal(caja().cuentas[0].reemplazadaPorCuentaId, nueva.id);
    assert.throws(() => pagar(anteriores[0]));
    pagar(nueva); assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
});
test('bloquea cambios de productos en cobro y permite volver a captura sin pagos', () => {
    const orden = preparar();
    const cuenta = caja().generarCuentaCompleta(orden);
    const comensalId = orden.comensales[0].id;
    const productoOrdenId = orden.comensales[0].productos[0].id;
    ordenes().agregarProducto({ comensalId, producto, cantidad: 1, modificadores: [], observaciones: '' });
    ordenes().actualizarProducto({ comensalId, productoOrdenId, cantidad: 3, modificadores: [], observaciones: '' });
    ordenes().cancelarProducto({ comensalId, productoOrdenId, motivo: 'prueba' });
    ordenes().duplicarProducto({ comensalId, productoOrdenId });
    assert.equal(ordenes().calcularTotalOrdenActiva(), 100);
    caja().cancelarCuentasPendientesPorOrden(orden.id);
    assert.equal(ordenes().ordenes[0].estado, 'ABIERTA');
    assert.equal(mesaStore.getState().mesas[0].estado, 'OCUPADA');
    assert.throws(() => pagar(cuenta));
    ordenes().agregarProducto({ comensalId, producto, cantidad: 1, modificadores: [], observaciones: '' });
    assert.equal(ordenes().calcularTotalOrdenActiva(), 200);
    assert.equal(caja().generarCuentaCompleta(orden).subtotal, 200);
});
test('rechaza cuentas desactualizadas o superpuestas antes de aceptar dinero', () => {
    const orden = preparar();
    const cuenta = caja().generarCuentaCompleta(orden);
    cajaStore.setState({ cuentas: [{ ...cuenta, subtotal: 90 }] });
    assert.throws(() => pagar(cuenta), /no coinciden/);
    cajaStore.setState({ cuentas: [cuenta, { ...cuenta, id: 'duplicada' }] });
    assert.throws(() => pagar(cuenta), /no coinciden/);
    assert.equal(ordenes().ordenes[0].estado, 'CUENTA');
});
test('redondea propinas y cambio a centavos', () => {
    const cuenta = caja().generarCuentaCompleta(preparar([10.05]));
    const pago = pagar(cuenta, { efectivoRecibido: 20, propina: { ...sinPropina, modo: 'PORCENTAJE', valorCapturado: 10 } });
    assert.equal(pago.propina, 1.01); assert.equal(pago.total, 11.06); assert.equal(pago.cambio, 8.94);
});
test('no genera cuentas sin consumo ni permite mezclar esquemas', () => {
    const vacia = preparar([0]);
    assert.throws(() => caja().generarCuentaCompleta(vacia));
    assert.throws(() => caja().generarCuentasPorComensal(vacia));
    const orden = preparar([100, 50]);
    caja().generarCuentaCompleta(orden);
    assert.throws(() => caja().generarCuentasPorComensal(orden));
    assert.equal(caja().obtenerCuentasPorOrden(orden.id).length, 1);
});

const { editarImporte, esImporteValido } = require('../src/modules/caja/utils/importe.ts');
const { asignacionesIniciales, asignarPagador } = require('../src/modules/caja/utils/agrupacionCuentas.ts');

test('cuatro comensales: el 1 paga 1, 2 y 3, y el 4 paga su consumo', async () => {
    const orden = preparar([100, 50, 25, 40]);
    const ids = orden.comensales.map((c) => c.id);
    const anteriores = caja().generarCuentasPorComensal(orden);
    let asignaciones = asignacionesIniciales(ids, anteriores);
    asignaciones = asignarPagador(asignaciones, ids[1], ids[0]);
    asignaciones = asignarPagador(asignaciones, ids[2], ids[0]);
    assert.deepEqual(asignaciones, { [ids[0]]: ids[0], [ids[1]]: ids[0], [ids[2]]: ids[0], [ids[3]]: ids[3] });
    const pagadores = [...new Set(Object.values(asignaciones))];
    const grupos = pagadores.map((pagador) => ids.filter((id) => asignaciones[id] === pagador));
    const cuentas = caja().generarCuentasAgrupadas(orden, grupos, anteriores.map((c) => c.id), pagadores);
    assert.deepEqual(cuentas.map((c) => [c.pagadorComensalId, c.comensalesIds, c.subtotal]), [
        [ids[0], ids.slice(0, 3), 175], [ids[3], [ids[3]], 40],
    ]);
    await cajaStore.persist.rehydrate();
    assert.deepEqual(asignacionesIniciales(ids, caja().obtenerCuentasPorOrden(orden.id)), asignaciones);
    pagar(cuentas[0]);
    assert.equal(caja().obtenerEstadoCobranzaOrden(orden.id).cuentasPendientes, 1);
    assert.equal(mesaStore.getState().mesas[0].estado, 'CUENTA');
    pagar(cuentas[1]);
    assert.equal(mesaStore.getState().mesas[0].estado, 'LIBRE');
});

test('separa un comensal de una cuenta completa y permite cambiar quién paga un grupo', () => {
    const orden = preparar([100, 50, 25, 40]);
    const ids = orden.comensales.map((c) => c.id);
    const anterior = caja().generarCuentaCompleta(orden);
    let asignaciones = asignacionesIniciales(ids, [anterior]);
    asignaciones = asignarPagador(asignaciones, ids[3], ids[3]);
    assert.deepEqual(Object.values(asignaciones), [ids[0], ids[0], ids[0], ids[3]]);
    asignaciones = asignarPagador(asignaciones, ids[0], ids[1]);
    assert.deepEqual(Object.values(asignaciones), [ids[1], ids[1], ids[1], ids[3]]);
    assert.throws(() => caja().generarCuentasAgrupadas(orden, [ids.slice(0, 3), [ids[3]]], [anterior.id], [ids[3], ids[0]]), /pertenecer/);
    assert.deepEqual(caja().cuentas, [anterior]);
});

test('el mesero puede reagrupar cuentas solicitadas sin permiso de Caja', () => {
    const { useAdminStore, tienePermiso } = require('../src/modules/administracion/store/admin.store.ts');
    const anterior = useAdminStore.getState();
    try {
        useAdminStore.setState({ usuarios: [...anterior.usuarios,
            { id: 'mesero-prueba', nombre: 'Mesero', correo: '', rolId: 'mesero', activo: true }], usuarioActivoId: 'mesero-prueba' });
        const orden = preparar([100, 50, 25, 40]);
        const ids = orden.comensales.map((c) => c.id);
        const cuentas = caja().generarCuentasPorComensal(orden);
        assert.equal(tienePermiso('CAJA'), false);
        const nuevas = caja().generarCuentasAgrupadas(orden, [ids.slice(0, 3), [ids[3]]], cuentas.map((c) => c.id), [ids[0], ids[3]]);
        assert.equal(nuevas[0].subtotal, 175);
        assert.equal(nuevas[0].usuarioAgrupacionId, 'mesero-prueba');
        assert.equal(tienePermiso('CAJA'), false);
    } finally {
        useAdminStore.setState(anterior);
    }
});

test('agrupa varios conjuntos, conserva centavos y libera al liquidar todos', () => {
    const orden = preparar([10.05, 20.10, 30.15, 40, 50, 0]);
    const ids = orden.comensales.map((c) => c.id);
    const cuentas = caja().generarCuentasAgrupadas(orden, [[ids[0], ids[1]], [ids[2], ids[3]], [ids[4]]], []);
    assert.deepEqual(cuentas.map((c) => c.subtotal), [30.15, 70.15, 50]);
    assert.deepEqual(cuentas.map((c) => c.tipoCuenta), ['AGRUPADA', 'AGRUPADA', 'COMENSAL']);
    assert.ok(cuentas.every((c) => c.usuarioAgrupacionId && c.usuarioAgrupacionNombre));
    pagar(cuentas[0]); pagar(cuentas[1]);
    assert.equal(mesaStore.getState().mesas[0].estado, 'CUENTA');
    pagar(cuentas[2]);
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
    assert.equal(mesaStore.getState().mesas[0].estado, 'LIBRE');
});

test('agrupación inválida no reemplaza ni crea cuentas', () => {
    const orden = preparar([100, 50, 0]);
    const ids = orden.comensales.map((c) => c.id);
    const anteriores = caja().generarCuentasPorComensal(orden);
    const esperadas = anteriores.map((c) => c.id);
    for (const grupos of [[], [[]], [[ids[0]]], [[ids[0], ids[0]], [ids[1]]], [[ids[0], 'ajeno']], [[ids[0], ids[1], ids[2]]]]) {
        assert.throws(() => caja().generarCuentasAgrupadas(orden, grupos, esperadas));
        assert.deepEqual(caja().cuentas, anteriores);
    }
    assert.throws(() => caja().generarCuentasAgrupadas(orden, [[ids[0], ids[1]]], []), /cambiaron/);
    assert.deepEqual(caja().cuentas, anteriores);
});

test('reagrupa pendientes después de un pago sin modificar la cuenta pagada', () => {
    const orden = preparar([100, 50, 25, 10]);
    const ids = orden.comensales.map((c) => c.id);
    const anteriores = caja().generarCuentasPorComensal(orden);
    pagar(anteriores[0]);
    const pagada = caja().cuentas[0];
    const nuevas = caja().generarCuentasAgrupadas(orden, [[ids[1], ids[2]], [ids[3]]], anteriores.map((c) => c.id));
    assert.deepEqual(caja().cuentas[0], pagada);
    assert.equal(caja().cuentas[1].reemplazadaPorCuentaId, nuevas[0].id);
    assert.throws(() => pagar(anteriores[1]));
    const activas = caja().obtenerCuentasPorOrden(orden.id).map((c) => c.id);
    assert.throws(() => caja().generarCuentasAgrupadas(orden, [[ids[0], ids[1], ids[2], ids[3]]], activas));
    pagar(nuevas[0]); pagar(nuevas[1]);
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
});

test('dividir cuenta completa conserva los vínculos de todos los reemplazos', () => {
    const orden = preparar([100, 50, 25]);
    const anterior = caja().generarCuentaCompleta(orden);
    const ids = orden.comensales.map((c) => c.id);
    const nuevas = caja().generarCuentasAgrupadas(orden, [[ids[0], ids[1]], [ids[2]]], [anterior.id]);
    assert.deepEqual(caja().cuentas[0].reemplazadaPorCuentasIds, nuevas.map((c) => c.id));
    assert.equal(caja().cuentas[0].estado, 'REEMPLAZADA');
    assert.equal(caja().cuentas[0].reemplazadaPorCuentaId, undefined);
    assert.throws(() => pagar(anterior));
});

test('no reagrupa cuentas en cobro ni órdenes cerradas', () => {
    const orden = preparar([100, 50]);
    const cuentas = caja().generarCuentasPorComensal(orden);
    cajaStore.setState({ cuentas: cuentas.map((c) => ({ ...c, estado: 'EN_COBRO' })) });
    const grupos = [orden.comensales.map((c) => c.id)];
    assert.throws(() => caja().generarCuentasAgrupadas(orden, grupos, cuentas.map((c) => c.id)), /en cobro/);
    cajaStore.setState({ cuentas });
    cuentas.forEach((c) => pagar(c));
    assert.throws(() => caja().generarCuentasAgrupadas(orden, grupos, cuentas.map((c) => c.id)), /cerrada/);
});
test('teclado numérico conserva centavos y evita decimales duplicados', () => {
    let valor = '';
    for (const tecla of ['2', '0', '0', '.', '5', '0']) valor = editarImporte(valor, tecla);
    assert.equal(valor, '200.50');
    assert.equal(editarImporte(valor, '1'), '200.50');
    assert.equal(editarImporte(valor, '.'), '200.50');
    assert.equal(editarImporte(valor, 'BORRAR'), '200.5');
    assert.equal(editarImporte(valor, 'LIMPIAR'), '');
    assert.equal(editarImporte('', '.'), '0.');
    assert.equal(editarImporte('0', '5'), '5');
    assert.equal(editarImporte('5', '00'), '500');
    assert.equal(editarImporte('', '00'), '0');
    assert.equal(editarImporte('99999999', '9'), '99999999');
    assert.equal(editarImporte('1', ','), '1.');
    assert.equal(editarImporte('1', '-'), '1');
    for (const invalido of ['', '-1', '1.234', '1..2', 'NaN', '100000000']) assert.equal(esImporteValido(invalido), false);
    for (const valido of ['0', '200', '0.50', '10.', '99999999.99']) assert.equal(esImporteValido(valido), true);
});

const { resolverCampoCaptura, editarReferencia } = require('../src/modules/caja/utils/capturaPago.ts');
test('al seleccionar referencia tras tarjeta, efectivo y propina, el teclado cambia de destino', () => {
    for (const metodo of ['MIXTO', 'TARJETA']) {
        assert.equal(resolverCampoCaptura('referencia', metodo), 'referencia');
    }
    assert.equal(resolverCampoCaptura('tarjeta', 'MIXTO'), 'tarjeta');
    assert.equal(resolverCampoCaptura('efectivo', 'MIXTO'), 'efectivo');
    assert.equal(resolverCampoCaptura('propina', 'MIXTO'), 'propina');
    assert.equal(resolverCampoCaptura('referencia', 'EFECTIVO'), 'efectivo');
    assert.equal(resolverCampoCaptura('efectivo', 'TARJETA'), 'propina');
    assert.equal(resolverCampoCaptura('tarjeta', 'EFECTIVO'), 'efectivo');
});
test('referencia conserva ceros, inserta en el cursor y permite reemplazar o borrar selección', () => {
    assert.deepEqual(editarReferencia('00', '1'), { valor: '001', cursor: 3 });
    assert.deepEqual(editarReferencia('AB12', '00', 2, 2), { valor: 'AB0012', cursor: 4 });
    assert.deepEqual(editarReferencia('AB12', '9', 2, 4), { valor: 'AB9', cursor: 3 });
    assert.deepEqual(editarReferencia('AB12', 'BORRAR', 2, 2), { valor: 'A12', cursor: 1 });
    assert.deepEqual(editarReferencia('AB12', 'BORRAR', 2, 4), { valor: 'AB', cursor: 2 });
    assert.deepEqual(editarReferencia('AB12', 'LIMPIAR'), { valor: '', cursor: 0 });
    assert.deepEqual(editarReferencia('AB12', 'BORRAR', 0, 0), { valor: 'AB12', cursor: 0 });
    assert.deepEqual(editarReferencia('0'.repeat(100), '1'), { valor: '0'.repeat(100), cursor: 100 });
});

test('cocina envía solo nuevos productos, conserva estación y evita envíos duplicados', async () => {
    const orden = preparar();
    assert.equal(ordenes().enviarACocina(orden.id), 1);
    assert.throws(() => ordenes().enviarACocina(orden.id), /pendientes/);
    const enviado = ordenes().obtenerOrdenActiva().comensales[0].productos[0];
    assert.equal(enviado.estado, 'ENVIADO_COCINA');
    assert.equal(enviado.estacionDestino, 'COCINA');
    assert.ok(enviado.fechaEnvioCocina);
    ordenes().agregarProducto({ comensalId: orden.comensales[0].id,
        producto: { ...producto, estacionDestino: 'BARRA' }, cantidad: 2, modificadores: [], observaciones: 'Sin hielo' });
    assert.equal(ordenes().enviarACocina(orden.id), 1);
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[0].fechaEnvioCocina, enviado.fechaEnvioCocina);
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[1].estacionDestino, 'BARRA');
    await ordenStore.persist.rehydrate();
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[1].observaciones, 'Sin hielo');
});

const { obtenerEstadoCaptura } = require('../src/modules/ordenes/utils/estadoCaptura.ts');

test('entregar y reabrir la mesa permite agregar otra ronda y pedir la cuenta al terminar', async () => {
    const orden = preparar();
    const productoId = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    for (const estado of ['PREPARANDO', 'LISTO', 'ENTREGADO']) {
        ordenes().avanzarProductoCocina(orden.id, productoId, estado);
        assert.equal(obtenerEstadoCaptura(ordenes().obtenerOrdenActiva(), caja().cuentas).bloqueada, false);
        assert.equal(mesaStore.getState().mesas[0].estado, 'OCUPADA');
        assert.equal(caja().cuentas.length, 0);
    }
    await ordenStore.persist.rehydrate();
    ordenes().limpiarOrdenActiva();
    const reabierta = ordenes().activarOrdenPorMesa(orden.mesaId);
    assert.equal(reabierta.id, orden.id);
    assert.equal(obtenerEstadoCaptura(reabierta, caja().cuentas).motivo, 'EN_SERVICIO');
    ordenes().agregarProducto({ comensalId: orden.comensales[0].id,
        producto, cantidad: 1, modificadores: [], observaciones: 'Segunda ronda' });
    assert.equal(ordenes().calcularTotalOrdenActiva(), 200);
    assert.equal(ordenes().enviarACocina(orden.id), 1);
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[0].estado, 'ENTREGADO');
    assert.equal(caja().generarCuentaCompleta(reabierta).subtotal, 200);
    assert.equal(obtenerEstadoCaptura(ordenes().obtenerOrdenActiva(), caja().cuentas).motivo, 'CUENTA_SOLICITADA');
});

test('cuenta sin pagos se puede anular desde la mesa y regenerar con el nuevo consumo', () => {
    const orden = preparar();
    const anterior = caja().generarCuentaCompleta(orden);
    assert.equal(obtenerEstadoCaptura(ordenes().obtenerOrdenActiva(), caja().cuentas).puedeRetomar, true);
    caja().cancelarCuentasPendientesPorOrden(orden.id, 'El cliente solicita más productos');
    assert.equal(obtenerEstadoCaptura(ordenes().obtenerOrdenActiva(), caja().cuentas).bloqueada, false);
    assert.equal(mesaStore.getState().mesas[0].estado, 'OCUPADA');
    ordenes().agregarProducto({ comensalId: orden.comensales[0].id, producto, cantidad: 1, modificadores: [], observaciones: '' });
    const nueva = caja().generarCuentaCompleta(ordenes().obtenerOrdenActiva());
    assert.equal(nueva.subtotal, 200);
    assert.notEqual(nueva.id, anterior.id);
    assert.throws(() => pagar(anterior));
    pagar(nueva);
    assert.equal(mesaStore.getState().mesas[0].estado, 'LIBRE');
});

test('cuentas de otras mesas no bloquean la captura y un pago parcial impide reabrir consumo', () => {
    const primera = preparar([100, 50]);
    const cuentas = caja().generarCuentasPorComensal(primera);
    const segunda = preparar();
    assert.equal(obtenerEstadoCaptura(segunda, caja().cuentas).bloqueada, false);
    pagar(cuentas[0]);
    const actual = ordenes().ordenes.find((o) => o.id === primera.id);
    assert.deepEqual(obtenerEstadoCaptura(actual, caja().cuentas), { bloqueada: true, puedeRetomar: false, motivo: 'CON_PAGOS' });
    assert.throws(() => caja().cancelarCuentasPendientesPorOrden(primera.id), /pagadas/);
});

test('pagos persistidos bloquean reapertura aunque el estado de cuenta esté desactualizado', () => {
    const orden = preparar([100, 50]);
    const cuentas = caja().generarCuentasPorComensal(orden);
    pagar(cuentas[0]);
    cajaStore.setState({ cuentas: caja().cuentas.map((c) => c.id === cuentas[0].id ? { ...c, estado: 'PENDIENTE' } : c) });
    assert.equal(obtenerEstadoCaptura(ordenes().obtenerOrdenActiva(), caja().cuentas).puedeRetomar, false);
    assert.throws(() => caja().cancelarCuentasPendientesPorOrden(orden.id), /pagadas/);
});

test('preparación valida transiciones y continúa aunque la cuenta esté pagada', () => {
    const orden = preparar();
    ordenes().enviarACocina(orden.id);
    const id = orden.comensales[0].productos[0].id;
    assert.throws(() => ordenes().avanzarProductoCocina(orden.id, id, 'LISTO'));
    ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO');
    assert.throws(() => ordenes().avanzarProductoCocina(orden.id, id, 'PREPARANDO'));
    pagar(caja().generarCuentaCompleta(orden));
    ordenes().avanzarProductoCocina(orden.id, id, 'LISTO');
    ordenes().avanzarProductoCocina(orden.id, id, 'ENTREGADO');
    assert.equal(ordenes().ordenes[0].estado, 'PAGADA');
    assert.equal(ordenes().ordenes[0].comensales[0].productos[0].estado, 'ENTREGADO');
});

test('productos sin comanda no se envían a cocina y conservan su consumo', () => {
    const orden = preparar();
    ordenes().agregarProducto({ comensalId: orden.comensales[0].id,
        producto: { ...producto, requiereComanda: false }, cantidad: 1, modificadores: [], observaciones: '' });
    assert.equal(ordenes().enviarACocina(orden.id), 1);
    assert.throws(() => ordenes().enviarACocina(orden.id), /pendientes/);
    assert.equal(ordenes().calcularTotalOrdenActiva(), 200);
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[1].enviadoACocina, false);
});

test('producto enviado no se edita; duplicarlo crea uno pendiente y cancelar conserva motivo', () => {
    const orden = preparar();
    const comensalId = orden.comensales[0].id;
    const productoOrdenId = orden.comensales[0].productos[0].id;
    ordenes().enviarACocina(orden.id);
    ordenes().actualizarProducto({ comensalId, productoOrdenId, cantidad: 3, modificadores: [], observaciones: 'Cambio' });
    assert.equal(ordenes().calcularTotalOrdenActiva(), 100);
    ordenes().duplicarProducto({ comensalId, productoOrdenId });
    const duplicado = ordenes().obtenerOrdenActiva().comensales[0].productos[1];
    assert.equal(duplicado.enviadoACocina, false);
    assert.equal(duplicado.fechaEnvioCocina, undefined);
    ordenes().cancelarProducto({ comensalId, productoOrdenId, motivo: 'Cliente cambió de platillo' });
    assert.throws(() => ordenes().avanzarProductoCocina(orden.id, productoOrdenId, 'PREPARANDO'));
    assert.equal(ordenes().obtenerOrdenActiva().comensales[0].productos[0].motivoCancelacion, 'Cliente cambió de platillo');
    assert.equal(ordenes().calcularTotalOrdenActiva(), 100);
});

const { useCorteStore: corteStore } = require('../src/modules/caja/store/corte.store.ts');
test('corte separa efectivo neto, tarjeta y propinas y no vuelve a incluir pagos cerrados', async () => {
    corteStore.setState({ cortes: [] });
    const cuenta = caja().generarCuentaCompleta(preparar([100]));
    pagar(cuenta, { metodoPago: 'MIXTO', importeTarjeta: 60, efectivoRecibido: 100,
        propina: { ...sinPropina, valorCapturado: 10 } });
    const corte = corteStore.getState().cerrarCorte(48);
    assert.deepEqual(corte.totales, { cantidad: 1, consumo: 100, propinas: 10, total: 110, efectivo: 50, tarjeta: 60 });
    assert.equal(corte.diferencia, -2);
    assert.throws(() => corteStore.getState().cerrarCorte(0), /pagos nuevos/);
    pagar(caja().generarCuentaCompleta(preparar([25])), { metodoPago: 'TARJETA' });
    const siguiente = corteStore.getState().cerrarCorte(0);
    assert.equal(siguiente.totales.total, 25);
    assert.equal(siguiente.totales.efectivo, 0);
    assert.ok(!siguiente.pagosIds.some((id) => corte.pagosIds.includes(id)));
    await corteStore.persist.rehydrate();
    assert.equal(corteStore.getState().cortes.length, 2);
});

test('corte rechaza importes inválidos sin alterar el historial', () => {
    corteStore.setState({ cortes: [] });
    pagar(caja().generarCuentaCompleta(preparar()));
    for (const importe of [-1, NaN, Infinity, 100000000]) assert.throws(() => corteStore.getState().cerrarCorte(importe));
    assert.equal(corteStore.getState().cortes.length, 0);
});

const { useCatalogoStore: catalogoStore } = require('../src/modules/catalogo/store/catalogo.store.ts');
test('catálogo editable persiste cambios y conserva precios de productos ya capturados', async () => {
    const original = catalogoStore.getState().productos[0];
    const orden = preparar([original.precio]);
    catalogoStore.getState().guardarProducto({ ...original, precio: original.precio + 10, disponible: false });
    await catalogoStore.persist.rehydrate();
    assert.equal(catalogoStore.getState().productos[0].precio, original.precio + 10);
    assert.equal(catalogoStore.getState().productos[0].disponible, false);
    assert.equal(ordenes().calcularTotalPorOrdenId(orden.id), original.precio);
    catalogoStore.getState().guardarProducto(original);
});

test('catálogo rechaza precios y referencias inválidas', () => {
    const catalogo = catalogoStore.getState();
    const original = catalogo.productos[0];
    for (const cambio of [{ precio: -1 }, { precio: NaN }, { precio: 1.001 }, { nombre: ' ' },
        { categoriaId: 'inexistente' }, { modificadoresIds: ['inexistente'] }]) {
        assert.throws(() => catalogo.guardarProducto({ ...original, ...cambio }));
    }
    assert.equal(catalogoStore.getState().productos[0].precio, original.precio);
    assert.throws(() => catalogo.guardarCategoria({ ...catalogo.categorias[0], nombre: '' }));
    assert.throws(() => catalogo.guardarModificador({ ...catalogo.modificadores[0], precio: Infinity }));
});
