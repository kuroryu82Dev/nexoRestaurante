/*
|--------------------------------------------------------------------------
| Archivo: NuevaOrdenParaLlevarModal.tsx
|--------------------------------------------------------------------------
| Función:
| Modal para capturar los datos mínimos de una nueva orden para llevar.
| Solicita nombre del cliente y teléfono opcional antes de crear la orden.
|--------------------------------------------------------------------------
| Módulo: Para Llevar
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - React
|--------------------------------------------------------------------------
*/

import { useState } from 'react';

interface Props {
    open: boolean;
    onClose: () => void;
    onConfirm: (params: {
        clienteNombre: string;
        clienteTelefono?: string;
    }) => void;
}

export function NuevaOrdenParaLlevarModal({
    open,
    onClose,
    onConfirm,
}: Props) {
    const [clienteNombre, setClienteNombre] = useState('');
    const [clienteTelefono, setClienteTelefono] = useState('');
    const [error, setError] = useState('');

    if (!open) return null;

    const cerrar = () => {
        setClienteNombre('');
        setClienteTelefono('');
        setError('');
        onClose();
    };

    const confirmar = () => {
        const nombreLimpio = clienteNombre.trim();

        if (!nombreLimpio) {
            setError('El nombre del cliente es obligatorio.');
            return;
        }

        onConfirm({
            clienteNombre: nombreLimpio,
            clienteTelefono: clienteTelefono.trim() || undefined,
        });

        setClienteNombre('');
        setClienteTelefono('');
        setError('');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
                <h2 className="text-2xl font-bold text-slate-900">
                    Nueva orden para llevar
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                    Captura los datos del cliente para identificar el pedido.
                </p>

                <div className="mt-6">
                    <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Nombre del cliente
                    </label>

                    <input
                        value={clienteNombre}
                        onChange={(event) => {
                            setClienteNombre(event.target.value);
                            if (error) setError('');
                        }}
                        className={`w-full rounded-xl border p-3 outline-none ${error
                                ? 'border-red-400 focus:border-red-500'
                                : 'border-slate-200 focus:border-green-500'
                            }`}
                        placeholder="Ej. Juan Pérez"
                    />

                    {error && (
                        <p className="mt-2 text-sm font-medium text-red-600">
                            {error}
                        </p>
                    )}
                </div>

                <div className="mt-5">
                    <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Teléfono
                    </label>

                    <input
                        value={clienteTelefono}
                        onChange={(event) => setClienteTelefono(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-green-500"
                        placeholder="Opcional"
                    />
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={cerrar}
                        className="rounded-xl bg-slate-100 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-200"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={confirmar}
                        className="rounded-xl bg-green-600 px-5 py-3 font-semibold text-white shadow hover:bg-green-700"
                    >
                        Crear orden
                    </button>
                </div>
            </div>
        </div>
    );
}