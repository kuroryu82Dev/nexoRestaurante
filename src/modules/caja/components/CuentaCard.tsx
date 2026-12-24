/*
|--------------------------------------------------------------------------
| Archivo: CuentaCard.tsx
|--------------------------------------------------------------------------
| Función:
| Muestra una cuenta generada dentro del módulo de Caja.
| Permite visualizar:
| - Tipo de cuenta
| - Estado
| - Comensales
| - Total
| - Acciones disponibles
|--------------------------------------------------------------------------
| Módulo: Caja
| Sprint: 2.5.1
|--------------------------------------------------------------------------
*/

import type { Cuenta } from '../types/pago.types';

interface Props {
    cuenta: Cuenta;

    nombresComensales: string[];
    nombrePagador?: string;

    onCobrar?: (cuenta: Cuenta) => void;

    onReemplazar?: (cuenta: Cuenta) => void;
}

const estadoStyles = {
    PENDIENTE:
        'bg-amber-100 text-amber-700',

    EN_COBRO:
        'bg-blue-100 text-blue-700',

    PAGADA:
        'bg-green-100 text-green-700',

    REEMPLAZADA:
        'bg-slate-200 text-slate-600',

    CANCELADA:
        'bg-red-100 text-red-700',
};

const estadoLabels = {
    PENDIENTE: 'Pendiente',

    EN_COBRO: 'En cobro',

    PAGADA: 'Pagada',

    REEMPLAZADA: 'Reemplazada',

    CANCELADA: 'Cancelada',
};

const tipoLabels = {
    COMPLETA: 'Cuenta completa',

    COMENSAL: 'Por comensal',

    AGRUPADA: 'Agrupada',
};

export function CuentaCard({
    cuenta,
    nombresComensales,
    nombrePagador,
    onCobrar,
    onReemplazar,
}: Props) {
    const puedeCobrar =
        (cuenta.estado === 'PENDIENTE' || cuenta.estado === 'EN_COBRO');

    const puedeReemplazar =
        cuenta.estado === 'PENDIENTE';

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h4 className="font-bold text-slate-900">
                        {tipoLabels[cuenta.tipoCuenta]}
                    </h4>

                    <p className="mt-1 text-sm text-slate-500">
                        {nombresComensales.join(', ')}
                    </p>
                    {nombrePagador && <p className="mt-1 font-semibold text-slate-700">Paga {nombrePagador}</p>}
                </div>

                <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${estadoStyles[cuenta.estado]
                        }`}
                >
                    {estadoLabels[cuenta.estado]}
                </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                    <p className="text-xs text-slate-500">
                        Subtotal
                    </p>

                    <p className="font-semibold">
                        ${cuenta.subtotal.toFixed(2)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-slate-500">
                        Total
                    </p>

                    <p className="font-bold text-green-600">
                        ${cuenta.total.toFixed(2)}
                    </p>
                </div>
            </div>

            {cuenta.motivoReemplazo && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                    {cuenta.motivoReemplazo}
                </div>
            )}

            <div className="mt-4 flex gap-2">
                <button
                    type="button"
                    disabled={!puedeCobrar}
                    onClick={() =>
                        onCobrar?.(cuenta)
                    }
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${puedeCobrar
                            ? 'bg-green-600 text-white hover:bg-green-700'
                            : 'cursor-not-allowed bg-slate-200 text-slate-500'
                        }`}
                >
                    Cobrar
                </button>

                {onReemplazar && <button
                    type="button"
                    disabled={!puedeReemplazar}
                    onClick={() =>
                        onReemplazar?.(cuenta)
                    }
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${puedeReemplazar
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'cursor-not-allowed bg-slate-200 text-slate-500'
                        }`}
                >
                    Reemplazar
                </button>}
            </div>
        </div>
    );
}
