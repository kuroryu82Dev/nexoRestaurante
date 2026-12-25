import type { Mesa } from '../types/mesa.types';

interface Props {
    open: boolean;
    mesa: Mesa | null;
    comensales: number;
    onChangeComensales: (value: number) => void;
    onClose: () => void;
    onConfirm: () => void;
    onReservar: () => void;
    error?: string;
}

export function AbrirMesaModal({
    open,
    mesa,
    comensales,
    onChangeComensales,
    onClose,
    onConfirm,
    onReservar,
    error,
}: Props) {
    if (!open || !mesa) return null;

    const disminuir = () => {
        if (comensales > 1) {
            onChangeComensales(comensales - 1);
        }
    };

    const aumentar = () => {
        onChangeComensales(comensales + 1);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
                <h2 className="text-2xl font-bold text-slate-900">
                    Abrir {mesa.nombreVisual}
                </h2>

                <p className="mt-1 text-slate-500">
                    {mesa.seccionNombre} · Capacidad sugerida: {mesa.capacidad}
                </p>

                <div className="my-8 text-center">
                    <p className="mb-4 text-sm font-semibold text-slate-500">
                        Número de comensales
                    </p>

                    <div className="flex items-center justify-center gap-6">
                        <button
                            type="button"
                            onClick={disminuir}
                            className="h-14 w-14 rounded-full bg-slate-200 text-3xl font-bold text-slate-700 hover:bg-slate-300"
                        >
                            -
                        </button>

                        <span className="w-20 text-5xl font-bold text-slate-900">
                            {comensales}
                        </span>

                        <button
                            type="button"
                            onClick={aumentar}
                            className="h-14 w-14 rounded-full bg-blue-600 text-3xl font-bold text-white hover:bg-blue-700"
                        >
                            +
                        </button>
                    </div>
                </div>

                {comensales > mesa.capacidad && (
                    <div className="mb-5 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
                        La cantidad supera la capacidad sugerida de la mesa.
                    </div>
                )}

                {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

                <button type="button" onClick={onReservar} className="mb-4 min-h-11 w-full rounded-xl border border-blue-200 px-4 font-semibold text-blue-700 hover:bg-blue-50">Reservar esta mesa</button>

                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-slate-100 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-200"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow hover:bg-blue-700"
                    >
                        Abrir mesa
                    </button>
                </div>
            </div>
        </div>
    );
}
