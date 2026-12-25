import { Armchair } from 'lucide-react';
import type { Mesa } from '../types/mesa.types';

interface Props {
    mesa: Mesa;
    onClick?: (mesa: Mesa) => void;
}

const estadoConfig = {
    LIBRE: {
        label: 'Disponible',
        className: 'border-green-300 bg-green-50 text-green-700',
    },
    OCUPADA: {
        label: 'Ocupada',
        className: 'border-amber-300 bg-amber-50 text-amber-700',
    },
    CUENTA: {
        label: 'Cuenta',
        className: 'border-red-300 bg-red-50 text-red-700',
    },
    RESERVADA: {
        label: 'Reservada',
        className: 'border-blue-300 bg-blue-50 text-blue-700',
    },
};

export function MesaCard({ mesa, onClick }: Props) {
    const config = estadoConfig[mesa.estado];

    return (
        <button
            onClick={() => onClick?.(mesa)}
            className={`rounded-2xl border p-5 text-center shadow-sm transition hover:scale-[1.02] hover:shadow-md ${config.className}`}
        >
            <Armchair className="mx-auto mb-3 h-8 w-8" />

            <h3 className="text-2xl font-bold">{mesa.nombreVisual}</h3>

            <p className="mt-2 text-sm">
                {mesa.estado === 'LIBRE'
                    ? config.label
                    : `${mesa.comensales} comensales`}
            </p>

            <p className="mt-1 text-sm">Capacidad: {mesa.capacidad}</p>

            {mesa.estado === 'RESERVADA' && <p className="mt-1 text-xs font-semibold">Reservada{mesa.reserva && <> · {mesa.reserva.nombre}<br />{new Date(mesa.reserva.fechaHora).toLocaleString('es-MX')}</>}</p>}

            <p className="mt-1 text-sm font-semibold">${mesa.total.toFixed(2)}</p>
        </button>
    );
}
