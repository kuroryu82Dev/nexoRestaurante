import type { Comensal } from '../types/orden.types';

interface Props {
    comensales: Comensal[];
    seleccionado: string | null;
    onSeleccionar: (id: string) => void;
}

export function ComensalesPanel({
    comensales,
    seleccionado,
    onSeleccionar,
}: Props) {
    return (
        <div className="h-full rounded-2xl bg-white p-4 shadow">
            <h2 className="mb-4 text-lg font-bold">Comensales</h2>

            <div className="space-y-2">
                {comensales.map((comensal) => (
                    <button
                        key={comensal.id}
                        type="button"
                        onClick={() => onSeleccionar(comensal.id)}
                        className={`w-full rounded-xl p-3 text-left transition ${seleccionado === comensal.id
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 hover:bg-slate-200'
                            }`}
                    >
                        <div className="font-semibold">{comensal.nombre}</div>

                        <div className="text-sm opacity-80">
                            ${comensal.subtotal.toFixed(2)}
                        </div>

                        <div className="mt-1 text-xs opacity-70">
                            {comensal.productos.length} productos
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}