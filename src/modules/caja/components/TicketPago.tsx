import { DocumentoImprimible } from '../../../shared/components/DocumentoImprimible';
import { useCajaStore } from '../store/caja.store';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import type { Pago } from '../types/pago.types';
import { useAdminStore } from '../../administracion/store/admin.store';

export function TicketPago({ pago, onClose }: { pago: Pago; onClose: () => void }) {
    const configuracion = useAdminStore((s) => s.configuracion);
    const cuenta = useCajaStore((s) => s.cuentas.find((c) => c.pagos.some((p) => p.id === pago.id)));
    const orden = useOrdenStore((s) => s.ordenes.find((o) => o.id === cuenta?.ordenId));
    const moneda = (n: number) => `$${n.toFixed(2)}`;
    return <DocumentoImprimible titulo="Ticket de pago" onClose={onClose}>
        <div className="space-y-3 font-mono text-sm [overflow-wrap:anywhere]">
            <h1 className="text-center text-xl font-bold">{configuracion.nombre}</h1>
            <p className="text-center">{configuracion.sucursal}</p>
            {configuracion.direccion && <p className="text-center">{configuracion.direccion}</p>}
            {configuracion.telefono && <p className="text-center">Tel. {configuracion.telefono}</p>}
            <p className="text-center">Comprobante de pago</p>
            <p>Orden: {orden?.folio ?? cuenta?.ordenId ?? '—'}</p>
            <p>Cuenta: {cuenta?.id}</p><p>Pago: {pago.id}</p>
            {cuenta?.pagadorComensalId && <p>Paga: {orden?.comensales.find((c) => c.id === cuenta.pagadorComensalId)?.nombre}</p>}
            <p>{new Date(pago.fechaPago).toLocaleString('es-MX')}</p>
            {orden?.comensales.filter((c) => cuenta?.comensalesIds.includes(c.id)).map((c) => <div key={c.id} className="border-t pt-2">
                <p className="font-bold">{c.nombre}</p>
                {c.productos.filter((p) => p.estado !== 'CANCELADO').map((p) => <div key={p.id} className="my-2">
                    <p className="flex justify-between gap-3"><span>{p.cantidad} × {p.nombre}</span><span>{moneda(p.subtotal)}</span></p>
                    {p.modificadores.map((m) => <p key={m.modificadorId} className="text-xs">+ {m.cantidad} × {m.nombre}</p>)}
                </div>)}
            </div>)}
            <div className="space-y-2 border-t pt-3">
                <p>Consumo: {moneda(pago.subtotal)}</p><p>Propina: {moneda(pago.propina)}</p>
                <p className="text-lg font-bold">Total pagado: {moneda(pago.total)}</p>
                <p>Método: {pago.metodoPago}</p>
                {pago.metodoPago !== 'EFECTIVO' && <p>Tarjeta: {moneda(pago.importeTarjeta ?? pago.total)}</p>}
                {pago.metodoPago !== 'TARJETA' && <><p>Efectivo recibido: {moneda(pago.efectivoRecibido ?? 0)}</p><p>Cambio: {moneda(pago.cambio ?? 0)}</p></>}
                {pago.referencia && <p>Referencia: {pago.referencia}</p>}
            </div>
            <p className="border-t pt-3 text-center">Gracias por tu visita</p>
        </div>
    </DocumentoImprimible>;
}
