import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import { useMesaStore } from '../../mesas/store/mesa.store';
import type { Orden } from '../../ordenes/types/orden.types';
import type { Cuenta, CrearCuentaParams, Pago, Propina, RegistrarPagoParams } from '../types/pago.types';
import { consumirProductosOrden } from '../../inventario/services/consumoOrden';
import { obtenerResponsable } from '../../administracion/store/admin.store';

interface CajaStore {
    cuentas: Cuenta[];
    crearCuenta: (params: CrearCuentaParams) => Cuenta;
    generarCuentaCompleta: (orden: Orden) => Cuenta;
    generarCuentasPorComensal: (orden: Orden) => Cuenta[];
    generarCuentasAgrupadas: (orden: Orden, grupos: string[][], cuentasEsperadas: string[], pagadoresIds?: string[]) => Cuenta[];
    registrarPago: (params: RegistrarPagoParams) => Pago;
    obtenerCuentasPorOrden: (ordenId: string) => Cuenta[];
    obtenerEstadoCobranzaOrden: (ordenId: string) => { totalCuentas: number; cuentasPagadas: number; cuentasPendientes: number };
    calcularPropina: (subtotal: number, propina: Propina) => Propina;
    tieneCuentasPagadas: (ordenId: string) => boolean;
    puedeCambiarTipoCuenta: (ordenId: string) => boolean;
    cancelarCuentasPendientesPorOrden: (ordenId: string, motivo?: string) => void;
    reemplazarCuentasPorCuentaCompleta: (orden: Orden, motivo?: string) => Cuenta | null;
}

export const redondear = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;
const centavos = (valor: number) => Math.round(valor * 100);
const activa = (cuenta: Cuenta) => cuenta.estado !== 'CANCELADA' && cuenta.estado !== 'REEMPLAZADA';
const totalOrden = (orden: Orden) => redondear(orden.comensales.reduce((suma, c) => suma + c.subtotal, 0));
const obtenerOrden = (ordenId: string) => {
    const orden = useOrdenStore.getState().ordenes.find((o) => o.id === ordenId);
    if (!orden || orden.estado === 'PAGADA' || orden.estado === 'CANCELADA') {
        throw new Error('La orden ya está cerrada o no existe.');
    }
    return orden;
};
const montoValido = (valor: number) => Number.isFinite(valor) && valor >= 0 && valor <= 99999999;

export const useCajaStore = create<CajaStore>()(persist((set, get) => ({
    cuentas: [],
    calcularPropina: (subtotal, propina) => {
        if (!montoValido(propina.valorCapturado) || !['MONTO', 'PORCENTAJE'].includes(propina.modo)) {
            throw new Error('La propina debe ser un importe válido mayor o igual a cero.');
        }
        return { ...propina, importeCalculado: redondear(propina.modo === 'PORCENTAJE'
            ? subtotal * propina.valorCapturado / 100 : propina.valorCapturado) };
    },
    crearCuenta: ({ ordenId, tipoCuenta, comensalesIds, subtotal }) => {
        const orden = obtenerOrden(ordenId);
        if (!montoValido(subtotal) || !comensalesIds.length || new Set(comensalesIds).size !== comensalesIds.length
            || comensalesIds.some((id) => !orden.comensales.some((c) => c.id === id))) {
            throw new Error('Los datos de la cuenta no son válidos.');
        }
        const existentes = get().cuentas.filter((c) => c.ordenId === ordenId && activa(c));
        const existente = existentes.find((c) => c.tipoCuenta === tipoCuenta
            && c.comensalesIds.length === comensalesIds.length && c.comensalesIds.every((id) => comensalesIds.includes(id)));
        if (existente) return existente;
        if (existentes.some((c) => c.comensalesIds.some((id) => comensalesIds.includes(id)))) {
            throw new Error('Ya existe una cuenta para estos comensales.');
        }
        const subtotalReal = redondear(orden.comensales.filter((c) => comensalesIds.includes(c.id)).reduce((s, c) => s + c.subtotal, 0));
        if (centavos(subtotal) !== centavos(subtotalReal)) throw new Error('El importe de la cuenta cambió. Vuelve a generarla.');
        const cuenta: Cuenta = {
            id: crypto.randomUUID(), ordenId, tipoCuenta, comensalesIds, subtotal: subtotalReal,
            propina: { modo: 'MONTO', valorCapturado: 0, importeCalculado: 0 }, total: subtotalReal,
            pagos: [], estado: 'PENDIENTE', fechaCreacion: new Date().toISOString(),
        };
        set((state) => ({ cuentas: [...state.cuentas, cuenta] }));
        useOrdenStore.getState().cambiarEstadoOrden(ordenId, 'CUENTA');
        if (orden.mesaId) useMesaStore.getState().cambiarEstadoMesa(orden.mesaId, 'CUENTA');
        return cuenta;
    },
    generarCuentaCompleta: (orden) => {
        const actual = obtenerOrden(orden.id);
        if (totalOrden(actual) <= 0) throw new Error('Agrega productos antes de generar la cuenta.');
        return get().crearCuenta({ ordenId: actual.id, tipoCuenta: 'COMPLETA',
            comensalesIds: actual.comensales.map((c) => c.id), subtotal: totalOrden(actual) });
    },
    generarCuentasPorComensal: (orden) => {
        const actual = obtenerOrden(orden.id);
        if (totalOrden(actual) <= 0) throw new Error('Agrega productos antes de generar cuentas.');
        if (get().cuentas.some((c) => c.ordenId === actual.id && activa(c))) {
            throw new Error('La orden ya tiene cuentas generadas.');
        }
        return actual.comensales.filter((c) => c.subtotal > 0).map((c) => get().crearCuenta({
            ordenId: actual.id, tipoCuenta: 'COMENSAL', comensalesIds: [c.id], subtotal: c.subtotal,
        }));
    },
    generarCuentasAgrupadas: (orden, grupos, cuentasEsperadas, pagadoresIds) => {
        const actual = obtenerOrden(orden.id);
        const existentes = get().obtenerCuentasPorOrden(actual.id);
        if (existentes.length !== cuentasEsperadas.length || existentes.some((c) => !cuentasEsperadas.includes(c.id))) {
            throw new Error('Las cuentas cambiaron. Cierra y vuelve a abrir la agrupación.');
        }
        const pendientes = existentes.filter((c) => c.estado !== 'PAGADA');
        if (pendientes.some((c) => c.estado !== 'PENDIENTE' || c.pagos.length > 0)) {
            throw new Error('Hay una cuenta en cobro; termina esa operación antes de agrupar.');
        }
        const pagados = new Set(existentes.filter((c) => c.estado === 'PAGADA').flatMap((c) => c.comensalesIds));
        const disponibles = actual.comensales.filter((c) => c.subtotal > 0 && !pagados.has(c.id));
        const ids = grupos.flat();
        if (!grupos.length || grupos.some((g) => !g.length) || new Set(ids).size !== ids.length
            || ids.length !== disponibles.length || ids.some((id) => !disponibles.some((c) => c.id === id))) {
            throw new Error('Asigna cada comensal con saldo a una sola cuenta. Las cuentas pagadas no se pueden modificar.');
        }
        const responsable = obtenerResponsable();
        if (pagadoresIds && (pagadoresIds.length !== grupos.length
            || grupos.some((grupo, i) => !grupo.includes(pagadoresIds[i])))) {
            throw new Error('Quien paga debe pertenecer a su cuenta.');
        }
        const fecha = new Date().toISOString();
        const nuevas: Cuenta[] = grupos.map((comensalesIds, i) => {
            const subtotal = redondear(disponibles.filter((c) => comensalesIds.includes(c.id)).reduce((s, c) => s + c.subtotal, 0));
            if (!montoValido(subtotal) || subtotal <= 0) throw new Error('El importe de la cuenta no es válido.');
            return { id: crypto.randomUUID(), ordenId: actual.id,
                tipoCuenta: comensalesIds.length > 1 ? 'AGRUPADA' : 'COMENSAL', comensalesIds: [...comensalesIds],
                pagadorComensalId: pagadoresIds?.[i] ?? comensalesIds[0],
                subtotal, total: subtotal, propina: { modo: 'MONTO', valorCapturado: 0, importeCalculado: 0 },
                pagos: [], estado: 'PENDIENTE', fechaCreacion: fecha,
                usuarioAgrupacionId: responsable.usuarioId, usuarioAgrupacionNombre: responsable.usuarioNombre };
        });
        const anteriores = new Set(pendientes.map((c) => c.id));
        set((state) => ({ cuentas: [...state.cuentas.map((c) => {
            if (!anteriores.has(c.id)) return c;
            const reemplazos = nuevas.filter((n) => n.comensalesIds.some((id) => c.comensalesIds.includes(id))).map((n) => n.id);
            return { ...c, estado: 'REEMPLAZADA' as const, fechaReemplazo: fecha,
                motivoReemplazo: `Agrupación por ${responsable.usuarioNombre}`,
                reemplazadaPorCuentaId: reemplazos.length === 1 ? reemplazos[0] : undefined,
                reemplazadaPorCuentasIds: reemplazos };
        }), ...nuevas] }));
        useOrdenStore.getState().cambiarEstadoOrden(actual.id, 'CUENTA');
        if (actual.mesaId) useMesaStore.getState().cambiarEstadoMesa(actual.mesaId, 'CUENTA');
        return nuevas;
    },
    registrarPago: ({ cuentaId, metodoPago, canalCobro, propina, efectivoRecibido, importeTarjeta, referencia }) => {
        const cuenta = get().cuentas.find((c) => c.id === cuentaId);
        if (!cuenta || !['PENDIENTE', 'EN_COBRO'].includes(cuenta.estado)) throw new Error('Esta cuenta ya no está pendiente de pago.');
        const orden = obtenerOrden(cuenta.ordenId);
        const cuentas = get().cuentas.filter((c) => c.ordenId === orden.id && activa(c));
        // También valida cuentas persistidas de versiones anteriores antes de cobrar.
        const ids = cuentas.flatMap((c) => c.comensalesIds);
        if (new Set(ids).size !== ids.length || ids.some((id) => !orden.comensales.some((c) => c.id === id))
            || orden.comensales.some((c) => c.subtotal > 0 && !ids.includes(c.id))
            || cuentas.some((c) => centavos(c.subtotal) !== centavos(orden.comensales.filter((p) => c.comensalesIds.includes(p.id)).reduce((s, p) => s + p.subtotal, 0)))) {
            throw new Error('Las cuentas no coinciden con la orden. Regresa a captura y vuelve a generarlas.');
        }
        if (!['EFECTIVO', 'TARJETA', 'MIXTO'].includes(metodoPago)
            || !['CAJA', 'MESERO_EFECTIVO', 'MESERO_TERMINAL'].includes(canalCobro)) throw new Error('Selecciona un método y canal válidos.');
        const propinaCalculada = get().calcularPropina(cuenta.subtotal, propina);
        const total = redondear(cuenta.subtotal + propinaCalculada.importeCalculado);
        const tarjeta = metodoPago === 'TARJETA' ? total : metodoPago === 'MIXTO' ? importeTarjeta ?? NaN : 0;
        if (!montoValido(tarjeta) || (metodoPago === 'MIXTO' && (centavos(tarjeta) <= 0 || centavos(tarjeta) >= centavos(total)))) {
            throw new Error('En pago mixto, la tarjeta debe cubrir una parte del total.');
        }
        const efectivo = metodoPago === 'TARJETA' ? 0 : efectivoRecibido ?? NaN;
        const efectivoNecesario = redondear(total - tarjeta);
        if (!montoValido(efectivo) || centavos(efectivo) < centavos(efectivoNecesario)) throw new Error('El efectivo recibido es insuficiente.');
        const pago: Pago = {
            id: crypto.randomUUID(), metodoPago, canalCobro, subtotal: cuenta.subtotal,
            propina: propinaCalculada.importeCalculado, total, importeTarjeta: redondear(tarjeta),
            efectivoRecibido: redondear(efectivo), cambio: redondear(efectivo - efectivoNecesario),
            referencia: referencia?.trim() || undefined, fechaPago: new Date().toISOString(),
            ...obtenerResponsable(),
        };
        consumirProductosOrden(orden.comensales.filter((c) => cuenta.comensalesIds.includes(c.id)).flatMap((c) => c.productos), orden.folio);
        set((state) => ({ cuentas: state.cuentas.map((c) => c.id === cuentaId
            ? { ...c, total, propina: propinaCalculada, pagos: [...c.pagos, pago], estado: 'PAGADA', fechaPago: pago.fechaPago } : c) }));
        const pendientes = get().cuentas.some((c) => c.ordenId === orden.id && activa(c) && c.estado !== 'PAGADA');
        useOrdenStore.getState().cambiarEstadoOrden(orden.id, pendientes ? 'CUENTA' : 'PAGADA');
        if (!pendientes && orden.mesaId) useMesaStore.getState().liberarMesa(orden.mesaId);
        return pago;
    },
    obtenerCuentasPorOrden: (ordenId) => get().cuentas.filter((c) => c.ordenId === ordenId && activa(c)),
    obtenerEstadoCobranzaOrden: (ordenId) => {
        const cuentas = get().obtenerCuentasPorOrden(ordenId);
        const cuentasPagadas = cuentas.filter((c) => c.estado === 'PAGADA').length;
        return { totalCuentas: cuentas.length, cuentasPagadas, cuentasPendientes: cuentas.length - cuentasPagadas };
    },
    tieneCuentasPagadas: (ordenId) => get().cuentas.some((c) => c.ordenId === ordenId && (c.estado === 'PAGADA' || c.pagos.length > 0)),
    puedeCambiarTipoCuenta: (ordenId) => !get().tieneCuentasPagadas(ordenId),
    cancelarCuentasPendientesPorOrden: (ordenId, motivo = 'Regreso a captura') => {
        const orden = obtenerOrden(ordenId);
        if (!get().puedeCambiarTipoCuenta(ordenId)) throw new Error('Ya hay cuentas pagadas; no se puede modificar la orden.');
        set((state) => ({ cuentas: state.cuentas.map((c) => c.ordenId === ordenId && activa(c)
            ? { ...c, estado: 'REEMPLAZADA', motivoReemplazo: motivo, fechaReemplazo: new Date().toISOString() } : c) }));
        useOrdenStore.getState().cambiarEstadoOrden(ordenId, 'ABIERTA');
        if (orden.mesaId) useMesaStore.getState().cambiarEstadoMesa(orden.mesaId, 'OCUPADA');
    },
    reemplazarCuentasPorCuentaCompleta: (orden, motivo = 'Cambio a cuenta completa') => {
        if (!get().puedeCambiarTipoCuenta(orden.id)) return null;
        const actual = obtenerOrden(orden.id);
        if (totalOrden(actual) <= 0) throw new Error('La orden no tiene importe por cobrar.');
        const anteriores = get().obtenerCuentasPorOrden(orden.id).map((c) => c.id);
        get().cancelarCuentasPendientesPorOrden(orden.id, motivo);
        const nueva = get().generarCuentaCompleta(actual);
        set((state) => ({ cuentas: state.cuentas.map((c) => anteriores.includes(c.id)
            ? { ...c, reemplazadaPorCuentaId: nueva.id } : c) }));
        return nueva;
    },
}), { name: 'nexo-pos-caja' }));
