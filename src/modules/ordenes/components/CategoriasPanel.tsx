import type { Categoria } from '../../catalogo/types/categoria.types';

interface Props {
    categorias: Categoria[];
    seleccionada: string;
    onSeleccionar: (id: string) => void;
}

export function CategoriasPanel({
    categorias,
    seleccionada,
    onSeleccionar,
}: Props) {
    return (
        <div className="h-full rounded-2xl bg-white p-4 shadow">
            <h2 className="mb-4 text-lg font-bold">
                Categorías
            </h2>

            <div className="space-y-2">
                {categorias.map((categoria) => (
                    <button
                        key={categoria.id}
                        onClick={() => onSeleccionar(categoria.id)}
                        className={`w-full rounded-xl p-3 text-left transition ${seleccionada === categoria.id
                                ? 'bg-green-600 text-white'
                                : 'bg-slate-100 hover:bg-slate-200'
                            }`}
                    >
                        {categoria.nombre}
                    </button>
                ))}
            </div>
        </div>
    );
}
