import type { Cuenta } from '../../caja/types/pago.types';
import type { Orden } from '../types/orden.types';

// La preparación de los productos no determina si se puede seguir capturando.
export function obtenerEstadoCaptura(orden: Orden | null, cuentas: Cuenta[]) {
    if (!orden) return { bloqueada: true, puedeRetomar: false, motivo: 'SIN_ORDEN' as const };
    if (orden.estado === 'PAGADA' || orden.estado === 'CANCELADA') {
        return { bloqueada: true, puedeRetomar: false, motivo: 'CERRADA' as const };
    }
    const cuentasOrden = cuentas.filter((cuenta) => cuenta.ordenId === orden.id);
    if (cuentasOrden.some((cuenta) => cuenta.estado === 'PAGADA' || cuenta.pagos.length > 0)) {
        return { bloqueada: true, puedeRetomar: false, motivo: 'CON_PAGOS' as const };
    }
    if (orden.estado === 'CUENTA' || cuentasOrden.some((cuenta) => cuenta.estado === 'PENDIENTE' || cuenta.estado === 'EN_COBRO')) {
        return { bloqueada: true, puedeRetomar: true, motivo: 'CUENTA_SOLICITADA' as const };
    }
    return { bloqueada: false, puedeRetomar: false, motivo: 'EN_SERVICIO' as const };
}
