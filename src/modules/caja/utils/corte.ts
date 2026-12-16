import type { Pago } from '../types/pago.types';

export interface TotalesCorte {
    cantidad: number;
    consumo: number;
    propinas: number;
    total: number;
    efectivo: number;
    tarjeta: number;
}

export function resumirPagos(pagos: Pago[]): TotalesCorte {
    const centavos = (n: number) => Math.round(n * 100);
    const total = pagos.reduce((s, p) => s + centavos(p.total), 0);
    const tarjeta = pagos.reduce((s, p) => s + centavos(p.importeTarjeta ?? (p.metodoPago === 'TARJETA' ? p.total : 0)), 0);
    return {
        cantidad: pagos.length,
        consumo: pagos.reduce((s, p) => s + centavos(p.subtotal), 0) / 100,
        propinas: pagos.reduce((s, p) => s + centavos(p.propina), 0) / 100,
        total: total / 100, tarjeta: tarjeta / 100, efectivo: (total - tarjeta) / 100,
    };
}
