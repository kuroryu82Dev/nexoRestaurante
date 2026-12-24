import type { Orden } from '../../ordenes/types/orden.types';
import type { Cuenta } from '../types/pago.types';

const tipos = { COMPLETA: 'Completa', COMENSAL: 'Individual', AGRUPADA: 'Agrupada' };
const estados = { PENDIENTE: 'Pendiente', EN_COBRO: 'En cobro', PAGADA: 'Pagada', CANCELADA: 'Cancelada', REEMPLAZADA: 'Reemplazada' };

export function CuentasOrdenTable({ orden, cuentas, onCobrar }: {
    orden: Orden;
    cuentas: Cuenta[];
    onCobrar: (cuenta: Cuenta) => void;
}) {
    return <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="sr-only">Cuentas de la orden {orden.folio}</caption>
            <thead className="bg-slate-100 text-xs text-slate-600">
                <tr>{['Cuenta', 'Comensales incluidos', 'Quién paga', 'Estado', 'Consumo', 'Total', 'Acción'].map((titulo) =>
                    <th key={titulo} scope="col" className={`px-3 py-2 font-semibold ${titulo === 'Consumo' || titulo === 'Total' ? 'text-right' : ''}`}>{titulo}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {cuentas.map((cuenta) => <tr key={cuenta.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium">{tipos[cuenta.tipoCuenta]}</td>
                    <td className="max-w-xs px-3 py-2">{orden.comensales.filter((c) => cuenta.comensalesIds.includes(c.id)).map((c) => c.nombre).join(', ')}</td>
                    <td className="px-3 py-2">{orden.comensales.find((c) => c.id === cuenta.pagadorComensalId)?.nombre ?? '—'}</td>
                    <td className="px-3 py-2"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${cuenta.estado === 'PAGADA' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{estados[cuenta.estado]}</span></td>
                    <td className="px-3 py-2 text-right tabular-nums">${cuenta.subtotal.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">${cuenta.total.toFixed(2)}</td>
                    <td className="px-3 py-2">
                        {['PENDIENTE', 'EN_COBRO'].includes(cuenta.estado)
                            ? <button type="button" onClick={() => onCobrar(cuenta)} className="min-h-9 rounded-lg bg-green-700 px-3 font-semibold text-white hover:bg-green-800">Cobrar</button>
                            : <span className="text-xs text-slate-500">Liquidada</span>}
                    </td>
                </tr>)}
            </tbody>
        </table>
    </div>;
}
