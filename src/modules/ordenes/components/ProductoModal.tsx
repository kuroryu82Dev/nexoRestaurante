/*
|--------------------------------------------------------------------------
| Archivo: ProductoModal.tsx
|--------------------------------------------------------------------------
| Función:
| Modal utilizado para agregar o editar productos dentro de una orden.
| Permite capturar cantidad, modificadores/extras y observaciones.
| Optimizado para tablet: modal compacto, dos columnas y scroll solo
| en la lista de modificadores.
|--------------------------------------------------------------------------
| Módulo: Ordenes
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - React
| - Catalogo
|--------------------------------------------------------------------------
*/

import { useMemo, useState } from 'react';
import type { Modificador } from '../../catalogo/types/modificador.types';
import type {
    ModificadorSeleccionado,
    ProductoCatalogo,
    ProductoOrden,
} from '../types/orden.types';

type ModoProductoModal = 'CREAR' | 'EDITAR';

interface Props {
    open: boolean;
    modo: ModoProductoModal;
    producto: ProductoCatalogo | null;
    productoOrden?: ProductoOrden | null;
    modificadores: Modificador[];
    onClose: () => void;
    onConfirm: (params: {
        cantidad: number;
        modificadores: ModificadorSeleccionado[];
        observaciones: string;
    }) => void;
}

export function ProductoModal({
    open,
    modo,
    producto,
    productoOrden,
    modificadores,
    onClose,
    onConfirm,
}: Props) {
    const [cantidad, setCantidad] = useState(() => modo === 'EDITAR' && productoOrden && !productoOrden.modificadores.length ? productoOrden.cantidad : 1);
    const [modificadoresSeleccionados, setModificadoresSeleccionados] = useState<
        ModificadorSeleccionado[]
    >(() => modo === 'EDITAR' && productoOrden ? productoOrden.modificadores : []);
    const [observaciones, setObservaciones] = useState(() => modo === 'EDITAR' ? productoOrden?.observaciones ?? '' : '');
    const [error, setError] = useState('');

    const tieneModificadoresSeleccionados =
        modificadoresSeleccionados.length > 0;

    const totalExtrasUnitario = useMemo(() => {
        return modificadoresSeleccionados.reduce(
            (total, item) => total + item.precioUnitario * item.cantidad,
            0
        );
    }, [modificadoresSeleccionados]);

    const subtotal = useMemo(() => {
        if (!producto) return 0;

        const cantidadFinal = tieneModificadoresSeleccionados ? 1 : cantidad;

        return (producto.precio + totalExtrasUnitario) * cantidadFinal;
    }, [
        producto,
        totalExtrasUnitario,
        cantidad,
        tieneModificadoresSeleccionados,
    ]);

    if (!open || !producto) return null;

    const estaSeleccionado = (modificadorId: string) => {
        return modificadoresSeleccionados.some(
            (item) => item.modificadorId === modificadorId
        );
    };

    const toggleModificador = (modificador: Modificador) => {
        setCantidad(1);
        setError('');

        setModificadoresSeleccionados((prev) => {
            const existe = prev.some(
                (item) => item.modificadorId === modificador.id
            );

            if (existe) {
                return prev.filter((item) => item.modificadorId !== modificador.id);
            }

            const restantes = modificador.tipo === 'RADIO' ? prev.filter((item) => !modificadores.some((m) => m.id === item.modificadorId && m.tipo === 'RADIO' && m.grupo === modificador.grupo)) : prev;
            return [
                ...restantes,
                {
                    modificadorId: modificador.id,
                    nombre: modificador.nombre,
                    cantidad: 1,
                    precioUnitario: modificador.precio,
                    subtotal: modificador.precio,
                },
            ];
        });
    };

    const confirmar = () => {
        const faltante = modificadores.find((m) => m.obligatorio && (m.tipo === 'RADIO'
            ? !modificadoresSeleccionados.some((s) => modificadores.some((opcion) => opcion.id === s.modificadorId && opcion.tipo === 'RADIO' && opcion.grupo === m.grupo))
            : !estaSeleccionado(m.id)));
        if (faltante) { setError(`Selecciona ${faltante.tipo === 'RADIO' ? `una opción de ${faltante.grupo}` : faltante.nombre}.`); return; }
        onConfirm({
            cantidad: tieneModificadoresSeleccionados ? 1 : cantidad,
            modificadores: modificadoresSeleccionados,
            observaciones,
        });
    };

    const titulo =
        modo === 'EDITAR' ? 'Editar producto' : 'Agregar producto';

    const textoBoton =
        modo === 'EDITAR' ? 'Guardar cambios' : 'Agregar';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
            <div className="w-full max-w-4xl rounded-3xl bg-white p-5 shadow-2xl">
                <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold text-blue-600">
                            {titulo}
                        </p>

                        <h2 className="mt-1 text-xl font-bold text-slate-900">
                            {producto.nombre}
                        </h2>

                        {producto.descripcion && (
                            <p className="mt-1 text-xs text-slate-500">
                                {producto.descripcion}
                            </p>
                        )}
                    </div>

                    <div className="rounded-2xl bg-green-50 px-5 py-3 text-right">
                        <p className="text-[11px] font-semibold uppercase text-green-700">
                            Precio base
                        </p>

                        <p className="text-2xl font-bold text-green-700">
                            ${producto.precio.toFixed(2)}
                        </p>
                    </div>
                </div>

                <div className="my-3 grid gap-4 lg:grid-cols-2">
                    <div>
                        <p className="mb-2 text-xs font-semibold text-slate-500">
                            Cantidad
                        </p>

                        <div className="flex items-center gap-4">
                            <button
                                type="button"
                                onClick={() =>
                                    setCantidad((value) => Math.max(1, value - 1))
                                }
                                disabled={tieneModificadoresSeleccionados}
                                className={`h-10 w-10 rounded-full text-xl font-bold ${tieneModificadoresSeleccionados
                                        ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                            >
                                -
                            </button>

                            <span className="w-10 text-center text-3xl font-bold">
                                {tieneModificadoresSeleccionados ? 1 : cantidad}
                            </span>

                            <button
                                type="button"
                                disabled={tieneModificadoresSeleccionados}
                                onClick={() => setCantidad((value) => value + 1)}
                                className={`h-10 w-10 rounded-full text-xl font-bold text-white ${tieneModificadoresSeleccionados
                                        ? 'cursor-not-allowed bg-slate-300'
                                        : 'bg-blue-600'
                                    }`}
                            >
                                +
                            </button>
                        </div>

                        {tieneModificadoresSeleccionados && (
                            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                                Preparación individual: cantidad fija en 1.
                            </p>
                        )}

                        <div className="mt-4">
                            <p className="mb-2 text-xs font-semibold text-slate-500">
                                Observaciones
                            </p>

                            <textarea
                                value={observaciones}
                                onChange={(event) =>
                                    setObservaciones(event.target.value)
                                }
                                placeholder="Ej. sin hielo, bien cocida, salsa aparte..."
                                className="h-16 w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <p className="mb-2 text-xs font-semibold text-slate-500">
                            Modificadores / Extras
                        </p>

                        {modificadores.length === 0 ? (
                            <div className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-400">
                                Este producto no tiene modificadores configurados.
                            </div>
                        ) : (
                            <div className="max-h-[250px] overflow-y-auto pr-2">
                                <div className="grid grid-cols-1 gap-2">
                                    {modificadores.map((modificador) => {
                                        const seleccionado = estaSeleccionado(
                                            modificador.id
                                        );

                                        return (
                                            <div key={modificador.id}>
                                            <button
                                                type="button"
                                                aria-pressed={seleccionado}
                                                onClick={() => toggleModificador(modificador)}
                                                className={`min-h-11 w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold ${seleccionado
                                                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                                                        : 'border-slate-200 bg-white text-slate-600'
                                                    }`}
                                            >
                                                <div>{modificador.nombre}{modificador.obligatorio ? ' *' : ''}</div>

                                                <div className="text-[11px] opacity-70">
                                                    {modificador.precio > 0
                                                        ? `+$${modificador.precio.toFixed(2)}`
                                                        : 'Sin costo'}
                                                </div>
                                            </button>
                                            {seleccionado && modificador.tipo === 'CANTIDAD' && <label className="mt-2 flex items-center gap-2 text-sm">Cantidad de {modificador.nombre}
                                                <input type="number" min="1" max="99" step="1" className="min-h-11 w-20 rounded-lg border p-2"
                                                    value={modificadoresSeleccionados.find((m) => m.modificadorId === modificador.id)?.cantidad ?? 1}
                                                    onChange={(e) => {
                                                        const nuevaCantidad = Number(e.target.value);
                                                        if (!Number.isInteger(nuevaCantidad) || nuevaCantidad < 1 || nuevaCantidad > 99) return;
                                                        setModificadoresSeleccionados((prev) => prev.map((m) => m.modificadorId === modificador.id
                                                            ? { ...m, cantidad: nuevaCantidad, subtotal: Math.round(m.precioUnitario * nuevaCantidad * 100) / 100 } : m));
                                                    }} />
                                            </label>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mb-3 rounded-xl border bg-slate-100 p-3 text-right">
                    <span className="text-xs text-slate-500">Subtotal</span>

                    <p className="text-xl font-bold text-slate-900">
                        ${subtotal.toFixed(2)}
                    </p>
                </div>

                <div className="flex justify-end gap-3 border-t pt-3">
                    {error && <p role="alert" className="mr-auto text-sm text-red-700">{error}</p>}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={confirmar}
                        className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-700"
                    >
                        {textoBoton}
                    </button>
                </div>
            </div>
        </div>
    );
}
