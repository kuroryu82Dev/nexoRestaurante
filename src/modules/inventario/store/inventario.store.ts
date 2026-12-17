import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { exigirPermiso, obtenerResponsable } from '../../administracion/store/admin.store';
import { useCatalogoStore } from '../../catalogo/store/catalogo.store';
import type { Compra, Consumo, Insumo, Movimiento, PerdidaElaboracion, Proveedor, Receta, SolicitudConsumo, Unidad } from '../types/inventario.types';
import { agruparDesglose, cantidad, contenidoBase, convertir, desglosarReceta, dinero, unidadBase } from '../utils/costos';

interface InventarioStore {
    insumos: Insumo[]; proveedores: Proveedor[]; recetas: Receta[];
    movimientos: Movimiento[]; compras: Compra[]; consumos: Consumo[]; perdidas: PerdidaElaboracion[];
    guardarInsumo: (insumo: Insumo) => void;
    guardarProveedor: (proveedor: Proveedor) => void;
    guardarReceta: (receta: Receta) => void;
    importarRecetas: (recetas: Receta[]) => void;
    registrarCompra: (datos: { proveedorId: string; documento: string; lineas: { insumoId: string; presentaciones: number; costoTotal: number }[] }) => void;
    registrarMerma: (datos: { insumoId: string; cantidad: number; unidad: Unidad; motivo: string }) => void;
    ajustarConteo: (datos: { insumoId: string; fisico: number; unidad: Unidad; motivo: string; ultimoMovimientoId: string | null }) => void;
    producir: (recetaId: string, salida: number, referencia: string) => void;
    consumir: (solicitudes: SolicitudConsumo[]) => void;
    perderElaboracion: (referencia: string, motivo: string) => void;
}
const validarNombre = (nombre: string) => { if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 100) throw new Error('Indica un nombre de hasta 100 caracteres.'); };
const motivoValido = (motivo: string) => { if (!motivo.trim() || motivo.length > 500) throw new Error('Escribe el motivo, de hasta 500 caracteres.'); };
const positivo = (n: number) => Number.isFinite(n) && n > 0 && n <= 1e9;
const costoValido = (n: number) => Number.isFinite(n) && n >= 0 && n <= 99999999.99;
const reemplazar = <T extends { id: string }>(valores: T[], valor: T) => valores.some((v) => v.id === valor.id) ? valores.map((v) => v.id === valor.id ? valor : v) : [...valores, valor];

export function saldoInsumo(insumo: Insumo, movimientos: Movimiento[]) {
    const ultimo = movimientos.findLast((m) => m.insumoId === insumo.id);
    return { existencia: ultimo?.saldoPosterior ?? 0,
        costoPromedio: ultimo?.costoPromedioPosterior ?? insumo.costoReferencia / contenidoBase(insumo), ultimoMovimientoId: ultimo?.id ?? null };
}
function nuevoMovimiento(insumo: Insumo, movimientos: Movimiento[], tipo: Movimiento['tipo'], delta: number, motivo: string, referencia: string, costoCompra?: number): Movimiento {
    const saldo = saldoInsumo(insumo, movimientos);
    const posterior = cantidad(saldo.existencia + delta);
    if (posterior < 0) throw new Error(`Existencia insuficiente de ${insumo.nombre}. Disponible: ${saldo.existencia} ${insumo.unidadBase}.`);
    const costo = costoCompra !== undefined ? costoCompra / delta : saldo.costoPromedio;
    const promedio = costoCompra !== undefined ? (saldo.existencia * saldo.costoPromedio + costoCompra) / posterior : saldo.costoPromedio;
    return { id: crypto.randomUUID(), insumoId: insumo.id, tipo, cantidad: delta, saldoPosterior: posterior,
        costoUnitario: costo, costoPromedioPosterior: promedio, costoMovimiento: dinero(Math.abs(delta) * costo),
        motivo: motivo.trim(), referencia, fecha: new Date().toISOString(), ...obtenerResponsable() };
}
function validarRecetas(recetas: Receta[], insumos: Insumo[]) {
    for (const receta of recetas) {
        if (!receta || typeof receta !== 'object' || typeof receta.id !== 'string' || !receta.id || receta.id.length > 120
            || typeof receta.destinoId !== 'string' || typeof receta.activa !== 'boolean' || !Array.isArray(receta.ingredientes)
            || typeof receta.instrucciones !== 'string' || receta.instrucciones.length > 5000) throw new Error('Cada receta debe incluir id, nombre, destino, destinoId, rendimiento, unidadRendimiento, ingredientes, instrucciones, costoObjetivoPorcentaje y activa.');
        validarNombre(receta.nombre);
        if (!receta.id || !['PREPARACION', 'PRODUCTO', 'MODIFICADOR'].includes(receta.destino)) throw new Error('Datos de receta inválidos.');
        if (!positivo(receta.rendimiento)) throw new Error('El rendimiento debe ser mayor que cero.');
        unidadBase(receta.unidadRendimiento);
        if (!receta.ingredientes.length) throw new Error('Agrega al menos un ingrediente.');
        if (!Number.isFinite(receta.costoObjetivoPorcentaje) || receta.costoObjetivoPorcentaje <= 0 || receta.costoObjetivoPorcentaje >= 100) throw new Error('El costo objetivo debe estar entre 0 y 100%, sin incluir los extremos.');
        if (receta.destino !== 'PREPARACION') {
            if (receta.unidadRendimiento !== 'PZA') throw new Error('Las recetas de menú y modificadores deben rendir porciones en piezas.');
            const catalogo = useCatalogoStore.getState();
            if (!(receta.destino === 'PRODUCTO' ? catalogo.productos : catalogo.modificadores).some((p) => p.id === receta.destinoId)) throw new Error('Selecciona un producto o modificador existente.');
            if (receta.activa && recetas.some((r) => r.id !== receta.id && r.activa && r.destino === receta.destino && r.destinoId === receta.destinoId)) throw new Error('Ya existe una receta activa para ese producto o modificador.');
        }
        for (const ingrediente of receta.ingredientes) {
            if (!ingrediente || typeof ingrediente.referenciaId !== 'string' || !ingrediente.referenciaId || !['INSUMO', 'RECETA'].includes(ingrediente.tipo) || !positivo(ingrediente.cantidad)) throw new Error('Cada ingrediente debe tener una referencia válida y una cantidad mayor que cero.');
            unidadBase(ingrediente.unidad);
        }
        if (receta.activa) desglosarReceta(receta.id, 1, recetas, insumos);
    }
}

export const useInventarioStore = create<InventarioStore>()(persist((set, get) => ({
    insumos: [], proveedores: [], recetas: [], movimientos: [], compras: [], consumos: [], perdidas: [],
    guardarInsumo: (insumo) => {
        exigirPermiso('CONFIGURACION');
        exigirPermiso('VER_COSTOS');
        validarNombre(insumo.nombre);
        const codigo = insumo.codigo?.trim().toUpperCase();
        if (codigo && !/^[A-Z0-9._-]{1,40}$/.test(codigo)) throw new Error('El código debe tener hasta 40 letras, números, puntos o guiones, sin espacios.');
        if (codigo && get().insumos.some((i) => i.id !== insumo.id && i.codigo?.trim().toUpperCase() === codigo)) throw new Error('Ya existe un insumo con ese código.');
        if (!insumo.id || !insumo.categoria.trim() || !insumo.presentacionCompra.trim()) throw new Error('Indica categoría y presentación de compra.');
        if (!['G', 'ML', 'PZA'].includes(insumo.unidadBase) || !positivo(insumo.contenidoCompra) || contenidoBase(insumo) <= 0) throw new Error('El contenido de compra no es válido.');
        if (!costoValido(insumo.costoReferencia) || !Number.isFinite(insumo.minimo) || insumo.minimo < 0) throw new Error('Revisa el costo de referencia y el mínimo.');
        if (!Number.isFinite(insumo.rendimientoPorcentaje) || insumo.rendimientoPorcentaje <= 0 || insumo.rendimientoPorcentaje > 100) throw new Error('El rendimiento debe ser mayor que cero y hasta 100%.');
        if (insumo.medidaCopa !== undefined && (insumo.unidadBase !== 'ML' || !positivo(insumo.medidaCopa) || insumo.medidaCopa > contenidoBase(insumo))) throw new Error('La copa debe medirse en ml y caber en la presentación.');
        const previo = get().insumos.find((i) => i.id === insumo.id);
        if (previo && previo.unidadBase !== insumo.unidadBase && (get().movimientos.some((m) => m.insumoId === insumo.id) || get().recetas.some((r) => r.ingredientes.some((i) => i.tipo === 'INSUMO' && i.referenciaId === insumo.id)))) throw new Error('No se puede cambiar la unidad base de un insumo con movimientos o recetas.');
        if (get().insumos.some((i) => i.id !== insumo.id && i.nombre.trim().toLowerCase() === insumo.nombre.trim().toLowerCase())) throw new Error('Ya existe ese insumo.');
        const insumos = reemplazar(get().insumos, { ...insumo, nombre: insumo.nombre.trim(), codigo: codigo || undefined });
        validarRecetas(get().recetas, insumos);
        set({ insumos });
    },
    guardarProveedor: (proveedor) => {
        exigirPermiso('COMPRAS'); validarNombre(proveedor.nombre);
        if (get().proveedores.some((p) => p.id !== proveedor.id && p.nombre.toLowerCase() === proveedor.nombre.trim().toLowerCase())) throw new Error('Ya existe ese proveedor.');
        set((s) => ({ proveedores: reemplazar(s.proveedores, { ...proveedor, nombre: proveedor.nombre.trim() }) }));
    },
    guardarReceta: (receta) => {
        exigirPermiso('RECETAS');
        const previo = get().recetas.find((r) => r.id === receta.id);
        const normalizada = { ...receta, nombre: receta.nombre.trim(), version: (previo?.version ?? 0) + 1 };
        const recetas = reemplazar(get().recetas, normalizada);
        validarRecetas(recetas, get().insumos);
        set({ recetas });
    },
    importarRecetas: (nuevas) => {
        exigirPermiso('RECETAS');
        if (!Array.isArray(nuevas) || !nuevas.length || nuevas.length > 200) throw new Error('El archivo debe contener entre 1 y 200 recetas.');
        if (nuevas.some((r) => !r || typeof r !== 'object' || typeof r.id !== 'string')) throw new Error('Cada receta del archivo debe ser un objeto con un ID válido.');
        if (new Set(nuevas.map((r) => r.id)).size !== nuevas.length) throw new Error('El archivo contiene IDs de receta duplicados.');
        let recetas = get().recetas;
        for (const receta of nuevas) {
            const previa = recetas.find((r) => r.id === receta.id);
            recetas = reemplazar(recetas, { ...receta, version: (previa?.version ?? 0) + 1 });
        }
        validarRecetas(recetas, get().insumos);
        set({ recetas });
    },
    registrarCompra: ({ proveedorId, documento, lineas }) => {
        exigirPermiso('COMPRAS');
        const proveedor = get().proveedores.find((p) => p.id === proveedorId && p.activo);
        if (!proveedor || !lineas.length) throw new Error('Selecciona un proveedor activo y al menos un insumo.');
        if (documento.trim() && get().compras.some((c) => c.proveedorId === proveedorId && c.documento.toLowerCase() === documento.trim().toLowerCase())) throw new Error('Ya registraste ese documento para el proveedor.');
        const id = crypto.randomUUID();
        const movimientos = [...get().movimientos];
        const detalle = lineas.map((linea) => {
            const insumo = get().insumos.find((i) => i.id === linea.insumoId && i.activo);
            if (!insumo || !positivo(linea.presentaciones) || !costoValido(linea.costoTotal)) throw new Error('Revisa los insumos, cantidades e importes de la compra.');
            const unidades = cantidad(contenidoBase(insumo) * linea.presentaciones);
            if (unidades <= 0) throw new Error('La cantidad de compra es demasiado pequeña.');
            const costoTotal = dinero(linea.costoTotal);
            movimientos.push(nuevoMovimiento(insumo, movimientos, 'COMPRA', unidades, `Compra a ${proveedor.nombre}`, id, costoTotal));
            return { ...linea, nombre: insumo.nombre, cantidadBase: unidades, costoTotal };
        });
        const compra: Compra = { id, proveedorId, proveedorNombre: proveedor.nombre, documento: documento.trim(), lineas: detalle,
            total: dinero(detalle.reduce((s, l) => s + l.costoTotal, 0)), fecha: new Date().toISOString(), ...obtenerResponsable() };
        set((s) => ({ movimientos, compras: [...s.compras, compra] }));
    },
    registrarMerma: (datos) => {
        exigirPermiso('MERMA'); motivoValido(datos.motivo);
        const insumo = get().insumos.find((i) => i.id === datos.insumoId);
        if (!insumo || !positivo(datos.cantidad)) throw new Error('Selecciona un insumo y una cantidad mayor que cero.');
        const unidades = convertir(datos.cantidad, datos.unidad, insumo.unidadBase);
        if (unidades <= 0) throw new Error('La cantidad de merma es demasiado pequeña.');
        const movimiento = nuevoMovimiento(insumo, get().movimientos, 'MERMA', -unidades, datos.motivo, crypto.randomUUID());
        set((s) => ({ movimientos: [...s.movimientos, movimiento] }));
    },
    ajustarConteo: (datos) => {
        exigirPermiso('AJUSTAR_INVENTARIO'); motivoValido(datos.motivo);
        const insumo = get().insumos.find((i) => i.id === datos.insumoId);
        if (!insumo) throw new Error('Selecciona un insumo.');
        const saldo = saldoInsumo(insumo, get().movimientos);
        if (saldo.ultimoMovimientoId !== datos.ultimoMovimientoId) throw new Error('El inventario cambió durante el conteo. Inicia un nuevo conteo antes de aplicar el ajuste.');
        const fisico = convertir(datos.fisico, datos.unidad, insumo.unidadBase);
        const delta = cantidad(fisico - saldo.existencia);
        const movimiento = nuevoMovimiento(insumo, get().movimientos, 'AJUSTE', delta, datos.motivo, crypto.randomUUID());
        set((s) => ({ movimientos: [...s.movimientos, movimiento] }));
    },
    producir: (recetaId, salida, referencia) => {
        exigirPermiso('RECETAS');
        if (!positivo(salida)) throw new Error('La producción debe ser mayor que cero.');
        if (!get().recetas.some((r) => r.id === recetaId && r.activa && r.destino !== 'PREPARACION')) throw new Error('Selecciona una receta de producto o modificador. Las preparaciones intermedias se consumen dentro de esas recetas.');
        get().consumir([{ referencia, descripcion: 'Producción registrada por administrador', recetas: [{ recetaId, cantidad: salida }] }]);
    },
    consumir: (solicitudes) => {
        const movimientos = [...get().movimientos];
        const consumos = [...get().consumos];
        for (const solicitud of solicitudes) {
            if (!solicitud.referencia) throw new Error('La producción necesita una referencia única.');
            if (consumos.some((c) => c.referencia === solicitud.referencia)) continue;
            const desglose = agruparDesglose(solicitud.recetas.flatMap((r) => desglosarReceta(r.recetaId, r.cantidad, get().recetas, get().insumos)));
            if (!desglose.length) continue;
            const id = crypto.randomUUID();
            const detalle = desglose.map((linea) => {
                const insumo = get().insumos.find((i) => i.id === linea.insumoId)!;
                const movimiento = nuevoMovimiento(insumo, movimientos, 'CONSUMO', -linea.cantidad, solicitud.descripcion, id);
                movimientos.push(movimiento);
                return { ...linea, nombre: insumo.nombre, costoUnitario: movimiento.costoUnitario };
            });
            consumos.push({ id, referencia: solicitud.referencia, descripcion: solicitud.descripcion, detalle,
                recetas: solicitud.recetas.map((r) => { const receta = get().recetas.find((v) => v.id === r.recetaId)!; return { id: receta.id, nombre: receta.nombre, version: receta.version, cantidad: r.cantidad }; }),
                costo: dinero(detalle.reduce((s, l) => s + l.cantidad * l.costoUnitario, 0)), fecha: new Date().toISOString(), ...obtenerResponsable() });
        }
        set({ movimientos, consumos });
    },
    perderElaboracion: (referencia, motivo) => {
        const consumo = get().consumos.find((c) => c.referencia === referencia);
        if (!consumo || get().perdidas.some((p) => p.consumoId === consumo.id)) return;
        motivoValido(motivo);
        set((s) => ({ perdidas: [...s.perdidas, { id: crypto.randomUUID(), consumoId: consumo.id, motivo: motivo.trim(), fecha: new Date().toISOString(), costo: consumo.costo, ...obtenerResponsable() }] }));
    },
}), { name: 'nexo-pos-inventario' }));

export function costearReceta(receta: Receta) {
    const { recetas, insumos, movimientos } = useInventarioStore.getState();
    const porUnidad = agruparDesglose(desglosarReceta(receta.id, 1, recetas, insumos));
    const costoUnidad = porUnidad.reduce((s, l) => s + l.cantidad * saldoInsumo(insumos.find((i) => i.id === l.insumoId)!, movimientos).costoPromedio, 0);
    const rendimiento = convertir(receta.rendimiento, receta.unidadRendimiento, unidadBase(receta.unidadRendimiento));
    return { costoUnidad, costoLote: dinero(costoUnidad * rendimiento), precioSugerido: dinero(costoUnidad / (receta.costoObjetivoPorcentaje / 100)) };
}
