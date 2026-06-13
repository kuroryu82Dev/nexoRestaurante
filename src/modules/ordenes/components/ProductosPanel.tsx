import type { Producto } from '../../catalogo/types/producto.types';

interface Props {
    productos: Producto[];
    onSeleccionarProducto: (producto: Producto) => void;
}

export function ProductosPanel({ productos, onSeleccionarProducto }: Props) {
    return (
        <div className="h-full rounded-2xl bg-white p-4 shadow">
            <h2 className="mb-4 text-lg font-bold">Productos</h2>

            <div className="grid grid-cols-2 gap-3">
                {productos.map((producto) => (
                    <button
                        key={producto.id}
                        type="button"
                        onClick={() => onSeleccionarProducto(producto)}
                        className="rounded-xl border border-slate-200 p-4 text-left hover:border-blue-500"
                    >
                        <div className="font-semibold">{producto.nombre}</div>

                        <div className="mt-2 text-green-600">
                            ${producto.precio.toFixed(2)}
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
