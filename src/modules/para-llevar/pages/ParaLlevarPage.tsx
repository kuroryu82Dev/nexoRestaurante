/*
|--------------------------------------------------------------------------
| Archivo: ParaLlevarPage.tsx
|--------------------------------------------------------------------------
| Función:
| Pantalla principal de pedidos para llevar.
| Muestra las órdenes abiertas tipo PARA_LLEVAR, permite crear nuevas órdenes
| con cliente y abrir una orden existente.
|--------------------------------------------------------------------------
| Módulo: Para Llevar
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - React
| - React Router
| - Zustand
|--------------------------------------------------------------------------
*/

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ShoppingBag } from 'lucide-react';

import { useOrdenStore } from '../../ordenes/store/orden.store';
import { NuevaOrdenParaLlevarModal } from '../components/NuevaOrdenParaLlevarModal';

const formatearFecha = (fecha: string) => {
    return new Intl.DateTimeFormat('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(fecha));
};

export function ParaLlevarPage() {
    const navigate = useNavigate();

    const {
        obtenerOrdenesParaLlevarAbiertas,
        crearOrden,
        activarOrden,
        calcularTotalPorOrdenId,
    } = useOrdenStore();

    const [modalAbierto, setModalAbierto] = useState(false);

    const ordenesParaLlevar = useMemo(() => {
        return obtenerOrdenesParaLlevarAbiertas().sort((a, b) =>
            b.fechaApertura.localeCompare(a.fechaApertura)
        );
    }, [obtenerOrdenesParaLlevarAbiertas]);

    const crearOrdenParaLlevar = (params: {
        clienteNombre: string;
        clienteTelefono?: string;
    }) => {
        const orden = crearOrden({
            tipo: 'PARA_LLEVAR',
            cantidadComensales: 1,
            clienteNombre: params.clienteNombre,
            clienteTelefono: params.clienteTelefono,
        });

        setModalAbierto(false);

        navigate('/ordenes/nueva', {
            state: {
                tipo: 'PARA_LLEVAR',
                ordenId: orden.id,
            },
        });
    };

    const abrirOrden = (ordenId: string) => {
        activarOrden(ordenId);

        navigate('/ordenes/nueva', {
            state: {
                tipo: 'PARA_LLEVAR',
                ordenId,
            },
        });
    };

    return (
        <section className="p-6">
            <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">
                        Para llevar
                    </h1>

                    <p className="text-slate-500">
                        Administra pedidos de mostrador, llamadas o WhatsApp.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setModalAbierto(true)}
                    className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white shadow hover:bg-green-700"
                >
                    <Plus size={20} />
                    Nueva orden
                </button>
            </div>

            {ordenesParaLlevar.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center shadow">
                    <ShoppingBag className="mx-auto mb-4 h-14 w-14 text-slate-300" />

                    <h2 className="text-xl font-bold text-slate-800">
                        No hay pedidos para llevar abiertos
                    </h2>

                    <p className="mt-2 text-slate-500">
                        Crea una nueva orden para empezar.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {ordenesParaLlevar.map((orden) => (
                        <button
                            key={orden.id}
                            type="button"
                            onClick={() => abrirOrden(orden.id)}
                            className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:scale-[1.01] hover:shadow-md"
                        >
                            <div className="mb-4 flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-semibold text-green-600">
                                        {orden.folio}
                                    </p>

                                    <h3 className="text-xl font-bold text-slate-900">
                                        {orden.clienteNombre ?? 'Cliente'}
                                    </h3>

                                    {orden.clienteTelefono && (
                                        <p className="text-sm text-slate-500">
                                            Tel: {orden.clienteTelefono}
                                        </p>
                                    )}
                                </div>

                                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                                    Abierta
                                </span>
                            </div>

                            <div className="flex items-end justify-between border-t pt-4">
                                <div>
                                    <p className="text-xs uppercase text-slate-400">
                                        Apertura
                                    </p>

                                    <p className="text-sm font-medium text-slate-600">
                                        {formatearFecha(orden.fechaApertura)}
                                    </p>
                                </div>

                                <div className="text-right">
                                    <p className="text-xs uppercase text-slate-400">
                                        Total
                                    </p>

                                    <p className="text-2xl font-bold text-slate-900">
                                        ${calcularTotalPorOrdenId(orden.id).toFixed(2)}
                                    </p>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            <NuevaOrdenParaLlevarModal
                open={modalAbierto}
                onClose={() => setModalAbierto(false)}
                onConfirm={crearOrdenParaLlevar}
            />
        </section>
    );
}