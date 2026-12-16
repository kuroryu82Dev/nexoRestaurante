import type { Pago } from '../types/pago.types';

const moneda = (valor: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(valor);

export function ResumenPago({ pago, onVerTicket }: { pago: Pago; onVerTicket?: () => void }) {
    return (
        <div className="space-y-2 rounded-2xl bg-green-50 p-4 text-sm text-slate-800">
            <p className="font-bold text-green-800">Pago registrado</p>
            <p>{new Date(pago.fechaPago).toLocaleString('es-MX')}</p>
            <p>Método: {pago.metodoPago === 'MIXTO' ? 'Efectivo y tarjeta' : pago.metodoPago === 'TARJETA' ? 'Tarjeta' : 'Efectivo'}</p>
            <p>Canal: {pago.canalCobro === 'CAJA' ? 'Caja' : pago.canalCobro === 'MESERO_TERMINAL' ? 'Mesero con terminal' : 'Mesero en efectivo'}</p>
            <p>Consumo: {moneda(pago.subtotal)}</p>
            <p>Propina: {moneda(pago.propina)}</p>
            <p className="text-lg font-bold">Total: {moneda(pago.total)}</p>
            {pago.metodoPago !== 'EFECTIVO' && <p>Tarjeta: {moneda(pago.importeTarjeta ?? pago.total)}</p>}
            {pago.metodoPago !== 'TARJETA' && <>
                <p>Efectivo recibido: {moneda(pago.efectivoRecibido ?? 0)}</p>
                <p className="font-bold">Cambio: {moneda(pago.cambio ?? 0)}</p>
            </>}
            {pago.referencia && <p>Referencia: {pago.referencia}</p>}
            {onVerTicket && <button type="button" onClick={onVerTicket} className="min-h-11 rounded-xl bg-green-800 px-4 py-2 font-semibold text-white">Ver / imprimir ticket</button>}
        </div>
    );
}
