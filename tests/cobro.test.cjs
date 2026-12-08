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
