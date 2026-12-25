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

const { useMesaStore } = require('../src/modules/mesas/store/mesa.store.ts');
const { useOrdenStore } = require('../src/modules/ordenes/store/orden.store.ts');
const { mesasIniciales, seccionesIniciales } = require('../src/modules/mesas/data/distribucionInicial.ts');
const { buscarEspacio, validarUbicacion } = require('../src/modules/mesas/utils/plano.ts');
const estado = () => useMesaStore.getState();

beforeEach(() => {
    storage.clear();
    useOrdenStore.setState({ ordenes: [], ordenActivaId: null, comensalSeleccionadoId: null, consecutivos: { mesa: 0, paraLlevar: 0, delivery: 0 } });
    useMesaStore.setState({ mesas: structuredClone(mesasIniciales), secciones: structuredClone(seccionesIniciales) });
});

function nuevaMesa(cambios = {}) {
    return { id: crypto.randomUUID(), seccionId: 'salon', numero: 3, nombreVisual: 'Mesa 03', capacidad: 4,
        forma: 'CUADRADA', posicion: { x: 400, y: 100 }, dimension: { width: 120, height: 120 }, ...cambios };
}

function datosReserva(cambios = {}) {
    return { nombre: ' Ana López ', telefono: '55 1234 5678', fechaHora: new Date(Date.now() + 3600000).toISOString(),
        comensales: 3, notas: ' Cumpleaños ', ...cambios };
}

test('reserva persiste datos, aparta mesa sin crear orden y evita dobles reservas', async () => {
    estado().reservarMesa('salon-1', datosReserva());
    const mesa = estado().mesas.find((m) => m.id === 'salon-1');
    assert.equal(mesa.estado, 'RESERVADA');
    assert.equal(mesa.comensales, 3);
    assert.equal(mesa.reserva.nombre, 'Ana López');
    assert.equal(mesa.reserva.notas, 'Cumpleaños');
    assert.equal(useOrdenStore.getState().ordenes.length, 0);
    assert.throws(() => estado().reservarMesa(mesa.id, datosReserva()));
    assert.throws(() => estado().abrirMesa(mesa.id, 1));
    assert.throws(() => estado().liberarMesa(mesa.id));
    assert.throws(() => useOrdenStore.getState().crearOrden({ mesaId: mesa.id, tipo: 'COMER_AQUI', cantidadComensales: 1 }), /reserva/);
    assert.throws(() => estado().eliminarMesa(mesa.id));
    assert.throws(() => estado().cambiarActividadSeccion('salon', false));
    await useMesaStore.persist.rehydrate();
    assert.deepEqual(estado().mesas.find((m) => m.id === mesa.id), mesa);
});

test('confirmar llegada abre mesa con comensales reservados y permite capturar la orden', () => {
    estado().reservarMesa('salon-1', datosReserva());
    const reserva = estado().mesas[0].reserva;
    assert.throws(() => estado().confirmarLlegadaReserva('salon-1', 'anterior'));
    const mesa = estado().confirmarLlegadaReserva('salon-1', reserva.id);
    assert.equal(mesa.estado, 'OCUPADA');
    assert.equal(mesa.comensales, 3);
    assert.equal(mesa.reserva, undefined);
    const orden = useOrdenStore.getState().crearOrden({ mesaId: mesa.id, seccionId: mesa.seccionId, tipo: 'COMER_AQUI', cantidadComensales: mesa.comensales });
    assert.equal(orden.comensales.length, 3);
    assert.throws(() => estado().confirmarLlegadaReserva(mesa.id, reserva.id));
    assert.throws(() => estado().cancelarReservaMesa(mesa.id, reserva.id));
    assert.equal(useOrdenStore.getState().ordenes.length, 1);
});

test('cancelación libera mesa y una acción vieja no cancela una reserva nueva', async () => {
    estado().reservarMesa('salon-1', datosReserva());
    const anterior = estado().mesas[0].reserva.id;
    estado().cancelarReservaMesa('salon-1', anterior);
    assert.equal(estado().mesas[0].estado, 'LIBRE');
    assert.equal(estado().mesas[0].comensales, 0);
    assert.equal(estado().mesas[0].reserva, undefined);
    estado().reservarMesa('salon-1', datosReserva({ nombre: 'Otra persona' }));
    const nueva = estado().mesas[0].reserva;
    assert.throws(() => estado().cancelarReservaMesa('salon-1', anterior));
    assert.throws(() => estado().confirmarLlegadaReserva('salon-1', anterior));
    await useMesaStore.persist.rehydrate();
    assert.equal(estado().mesas[0].reserva.id, nueva.id);
    estado().cancelarReservaMesa('salon-1', nueva.id);
    await useMesaStore.persist.rehydrate();
    assert.equal(estado().mesas[0].estado, 'LIBRE');
    assert.equal(useOrdenStore.getState().ordenes.length, 0);
});

test('reserva rechaza datos inválidos, áreas inactivas y mesas en servicio sin alterar el estado', () => {
    const antes = structuredClone(estado().mesas);
    for (const cambios of [{ nombre: ' ' }, { nombre: 'a'.repeat(101) }, { telefono: '123' }, { telefono: 'abcdefghij' },
        { fechaHora: 'inválida' }, { fechaHora: new Date(Date.now() - 60000).toISOString() },
        { comensales: 0 }, { comensales: 1.5 }, { comensales: 5 }, { notas: 'a'.repeat(501) }]) {
        assert.throws(() => estado().reservarMesa('salon-1', datosReserva(cambios)));
        assert.deepEqual(estado().mesas, antes);
    }
    assert.throws(() => estado().reservarMesa('no-existe', datosReserva()));
    estado().cambiarActividadSeccion('salon', false);
    assert.throws(() => estado().reservarMesa('salon-1', datosReserva()), /inactiva/);
    estado().cambiarActividadSeccion('salon', true);
    useOrdenStore.getState().crearOrden({ mesaId: 'salon-1', tipo: 'COMER_AQUI', cantidadComensales: 1 });
    assert.throws(() => estado().reservarMesa('salon-1', datosReserva()));
});

test('crear, renombrar y ordenar áreas persiste sin alterar mesas en servicio', async () => {
    estado().guardarSeccion({ nombre: ' Jardín ', descripcion: 'Mesas exteriores' });
    const jardin = estado().secciones.find((s) => s.nombre === 'Jardín');
    assert.ok(jardin.activa);
    estado().moverSeccion(jardin.id, -1);
    assert.equal(estado().secciones.slice().sort((a, b) => a.orden - b.orden)[3].id, jardin.id);
    estado().abrirMesa('salon-1', 3);
    estado().actualizarTotalMesa('salon-1', 250);
    estado().guardarSeccion({ id: 'salon', nombre: 'Salón principal' });
    const ocupada = estado().mesas.find((m) => m.id === 'salon-1');
    assert.equal(ocupada.seccionNombre, 'Salón principal');
    assert.equal(ocupada.estado, 'OCUPADA');
    assert.equal(ocupada.comensales, 3);
    assert.equal(ocupada.total, 250);
    await useMesaStore.persist.rehydrate();
    assert.equal(estado().mesas.find((m) => m.id === ocupada.id).total, 250);
    assert.equal(estado().secciones.find((s) => s.id === 'salon').nombre, 'Salón principal');
    assert.deepEqual(estado().secciones.map((s) => s.orden).sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

test('áreas rechazan nombres vacíos o duplicados sin perder configuración', () => {
    for (const nombre of ['', '   ', 'sALÓN', 'a'.repeat(61)]) assert.throws(() => estado().guardarSeccion({ nombre }));
    assert.throws(() => estado().guardarSeccion({ id: 'no-existe', nombre: 'Otro' }));
    assert.equal(estado().secciones.length, seccionesIniciales.length);
    estado().moverSeccion('salon', -1);
    assert.equal(estado().secciones[0].id, 'salon');
});

test('desactivar un área conserva su plano y reactivarla recupera las mismas mesas', async () => {
    const antes = structuredClone(estado().mesas);
    estado().cambiarActividadSeccion('salon', false);
    assert.equal(estado().secciones.find((s) => s.id === 'salon').activa, false);
    await useMesaStore.persist.rehydrate();
    assert.deepEqual(estado().mesas, antes);
    estado().cambiarActividadSeccion('salon', true);
    assert.deepEqual(estado().mesas, antes);
});

test('ocupación, reserva y cuenta impiden desactivar un área o eliminar una mesa', () => {
    for (const estadoMesa of ['OCUPADA', 'RESERVADA', 'CUENTA']) {
        estado().cambiarEstadoMesa('salon-1', estadoMesa);
        assert.throws(() => estado().cambiarActividadSeccion('salon', false), /desactivar/);
        assert.throws(() => estado().eliminarMesa('salon-1'), /servicio o reservada/);
        assert.throws(() => estado().guardarMesa({ ...estado().mesas[0], capacidad: 8 }), /servicio o reservada/);
    }
    assert.equal(estado().secciones.find((s) => s.id === 'salon').activa, true);
});

test('orden abierta protege área y mesa aunque el estado visual diga libre', () => {
    const orden = useOrdenStore.getState().crearOrden({ mesaId: 'salon-1', seccionId: 'salon', tipo: 'COMER_AQUI', cantidadComensales: 1 });
    assert.equal(estado().mesas[0].estado, 'LIBRE');
    assert.throws(() => estado().cambiarActividadSeccion('salon', false));
    assert.throws(() => estado().eliminarMesa('salon-1'));
    useOrdenStore.getState().cambiarEstadoOrden(orden.id, 'PAGADA');
    estado().eliminarMesa('salon-1');
    assert.ok(!estado().mesas.some((m) => m.id === 'salon-1'));
});

test('guardado antiguo sin áreas conserva mesas, saldos y áreas personalizadas', async () => {
    const mesa = { ...structuredClone(mesasIniciales[0]), seccionId: 'privado', seccionNombre: 'Privado', estado: 'CUENTA', total: 370 };
    storage.set('nexo-pos-mesas', JSON.stringify({ state: { mesas: [mesa] }, version: 0 }));
    await useMesaStore.persist.rehydrate();
    assert.deepEqual(estado().mesas, [mesa]);
    assert.equal(estado().secciones.find((s) => s.id === 'privado').nombre, 'Privado');
    assert.equal(typeof estado().guardarMesa, 'function');
    assert.throws(() => estado().cambiarActividadSeccion('privado', false));
});

test('eliminar todas las mesas y recargar no vuelve a crear las de ejemplo', async () => {
    for (const mesa of [...estado().mesas]) estado().eliminarMesa(mesa.id);
    await useMesaStore.persist.rehydrate();
    assert.equal(estado().mesas.length, 0);
    assert.equal(estado().secciones.length, seccionesIniciales.length);
});

test('crear, mover y cambiar una mesa de área conserva su identidad y persiste el plano', async () => {
    const mesa = nuevaMesa();
    estado().guardarMesa(mesa);
    estado().guardarMesa({ ...mesa, posicion: { x: 600, y: 300 }, forma: 'REDONDA', capacidad: 6 });
    estado().guardarMesa({ ...estado().mesas.find((m) => m.id === mesa.id), seccionId: 'barra', numero: 2 });
    await useMesaStore.persist.rehydrate();
    const guardada = estado().mesas.find((m) => m.id === mesa.id);
    assert.equal(guardada.seccionNombre, 'Barra');
    assert.equal(guardada.forma, 'REDONDA');
    assert.equal(guardada.capacidad, 6);
    assert.equal(guardada.estado, 'LIBRE');
    assert.deepEqual(guardada.posicion, { x: 600, y: 300 });
    estado().eliminarMesa(mesa.id);
    assert.ok(!estado().mesas.some((m) => m.id === mesa.id));
});

test('plano rechaza superposiciones, posiciones fuera del límite y mesas inválidas', () => {
    for (const cambios of [
        { posicion: { x: 40, y: 80 } }, { posicion: { x: -10, y: 0 } }, { posicion: { x: 950, y: 550 } },
        { dimension: { width: 20, height: 20 } }, { dimension: { width: NaN, height: 120 } },
        { dimension: { width: 120, height: 90 } }, { capacidad: 0 }, { numero: 1 }, { forma: 'OTRA' },
    ]) assert.throws(() => estado().guardarMesa(nuevaMesa(cambios)));
    assert.equal(estado().mesas.length, mesasIniciales.length);
    estado().cambiarActividadSeccion('salon', false);
    assert.throws(() => estado().guardarMesa(nuevaMesa()), /área activa/);
});

test('ubicación automática encuentra espacio libre y detecta plano lleno', () => {
    const posicion = buscarEspacio(estado().mesas, 'salon');
    assert.doesNotThrow(() => validarUbicacion({ ...nuevaMesa(), posicion }, estado().mesas));
    const ocupandoTodo = [{ ...nuevaMesa(), posicion: { x: 0, y: 0 }, dimension: { width: 1000, height: 600 } }];
    assert.throws(() => buscarEspacio(ocupandoTodo, 'salon'), /espacio disponible/);
    for (const mesa of mesasIniciales) assert.doesNotThrow(() => validarUbicacion(mesa, mesasIniciales));
});
