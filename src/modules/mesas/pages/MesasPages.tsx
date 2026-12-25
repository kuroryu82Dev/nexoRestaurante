/*
|--------------------------------------------------------------------------
| Archivo: MesasPage.tsx
|--------------------------------------------------------------------------
| Función:
| Pantalla principal del módulo de mesas.
| Muestra las mesas agrupadas por sección, permite filtrar por sección,
| abrir una mesa libre capturando comensales y navegar a la orden.
|--------------------------------------------------------------------------
| Módulo: Mesas
| Sprint: 2.2.3
|--------------------------------------------------------------------------
| Dependencias:
| - React
| - React Router
| - Zustand
|--------------------------------------------------------------------------
*/

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { MesaCard } from '../components/MesaCard';
import { AbrirMesaModal } from '../components/AbrirMesaModal';
import { ReservaMesaModal } from '../components/ReservaMesaModal';
import { useMesaStore } from '../store/mesa.store';
import { PlanoMesas } from '../components/PlanoMesas';
import { tienePermiso } from '../../administracion/store/admin.store';

import type { Mesa } from '../types/mesa.types';

export function MesasPage() {
    const navigate = useNavigate();

    const { mesas, secciones, abrirMesa } = useMesaStore();
    const [vista, setVista] = useState<'LISTA' | 'PLANO'>('PLANO');

    const [seccionSeleccionada, setSeccionSeleccionada] =
        useState<string>('todas');

    const [mesaSeleccionada, setMesaSeleccionada] =
        useState<Mesa | null>(null);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [comensales, setComensales] = useState(1);
    const [reservaMesaId, setReservaMesaId] = useState<string | null>(null);
    const mesaReserva = mesas.find((m) => m.id === reservaMesaId);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    const seccionesActivas = useMemo(() => {
        return secciones
            .filter((seccion) => seccion.activa)
            .sort((a, b) => a.orden - b.orden);
    }, [secciones]);
    const seccionActual = seccionSeleccionada === 'todas' || seccionesActivas.some((s) => s.id === seccionSeleccionada) ? seccionSeleccionada : 'todas';

    const mesasFiltradas = useMemo(() => {
        if (seccionActual === 'todas') {
            return mesas;
        }

        return mesas.filter((mesa) => mesa.seccionId === seccionActual);
    }, [seccionActual, mesas]);

    const seccionesParaMostrar = useMemo(() => {
        if (seccionActual === 'todas') {
            return seccionesActivas;
        }

        return seccionesActivas.filter(
            (seccion) => seccion.id === seccionActual
        );
    }, [seccionActual, seccionesActivas]);

    const seleccionarMesa = (mesa: Mesa) => {
        setError(''); setMensaje('');
        setMesaSeleccionada(mesa);

        if (mesa.estado === 'RESERVADA') {
            setReservaMesaId(mesa.id);
            return;
        }

        if (mesa.estado === 'LIBRE') {
            setComensales(1);
            setModalAbierto(true);
            return;
        }

        navigate(`/ordenes/${mesa.id}`, {
            state: {
                mesa,
                comensales: mesa.comensales,
            },
        });
    };

    const cerrarModal = () => {
        setModalAbierto(false);
        setMesaSeleccionada(null);
        setComensales(1);
    };

    const confirmarAbrirMesa = () => {
        if (!mesaSeleccionada) return;

        const mesaActualizada: Mesa = {
            ...mesaSeleccionada,
            estado: 'OCUPADA',
            comensales,
            total: 0,
        };

        try { abrirMesa(mesaSeleccionada.id, comensales); }
        catch (e) { setError(e instanceof Error ? e.message : 'No se pudo abrir la mesa.'); return; }

        navigate(`/ordenes/${mesaSeleccionada.id}`, {
            state: {
                mesa: mesaActualizada,
                comensales,
            },
        });

        cerrarModal();
    };

    return (
        <section className="p-6">
            <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Mesas</h1>
                    <p className="text-slate-500">
                        Selecciona un área y administra las mesas del restaurante.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    {(['PLANO', 'LISTA'] as const).map((opcion) => <button key={opcion} type="button" aria-pressed={vista === opcion} onClick={() => setVista(opcion)} className={`min-h-11 rounded-xl px-5 py-3 font-semibold ${vista === opcion ? 'bg-blue-700 text-white' : 'bg-white text-slate-700'}`}>{opcion === 'LISTA' ? 'Lista' : 'Plano'}</button>)}
                    {tienePermiso('CONFIGURACION') && <button type="button" onClick={() => navigate('/ajustes')} className="min-h-11 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white">Configurar áreas y mesas</button>}
                </div>
            </div>

            <div className="mb-5 flex flex-wrap gap-3">
                <button
                    type="button"
                    onClick={() => setSeccionSeleccionada('todas')}
                    className={`rounded-full px-5 py-2 text-sm font-semibold transition ${seccionActual === 'todas'
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                >
                        Todas las áreas
                </button>

                {seccionesActivas.map((seccion) => (
                    <button
                        type="button"
                        key={seccion.id}
                        onClick={() => setSeccionSeleccionada(seccion.id)}
                        className={`rounded-full px-5 py-2 text-sm font-semibold transition ${seccionActual === seccion.id
                            ? 'bg-blue-600 text-white shadow'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        {seccion.nombre}
                    </button>
                ))}
            </div>

            <div className="mb-5 flex flex-wrap gap-4 text-sm text-slate-600">
                <span>🟢 Disponible</span>
                <span>🟡 Ocupada</span>
                <span>🔴 Esperando pago</span>
                <span>🔵 Reservada</span>
            </div>

            <div className="space-y-8">
                {mensaje && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{mensaje}</p>}
                {seccionesParaMostrar.map((seccion) => {
                    const mesasDeSeccion = mesasFiltradas
                        .filter((mesa) => mesa.seccionId === seccion.id)
                        .sort((a, b) => a.numero - b.numero);

                    return (
                        <div key={seccion.id}>
                            <div className="mb-3 flex items-center gap-3">
                                <h2 className="text-xl font-bold text-slate-800">
                                    {seccion.nombre}
                                </h2>

                                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                                    {mesasDeSeccion.length} mesas
                                </span>
                            </div>

                            {mesasDeSeccion.length === 0 ? <p className="rounded-2xl bg-white p-5 text-slate-500">Esta área no tiene mesas. Agrégalas en Ajustes.</p> : vista === 'PLANO' ? <PlanoMesas mesas={mesasDeSeccion} onSeleccionar={seleccionarMesa} /> : <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                                {mesasDeSeccion.map((mesa) => (
                                    <MesaCard
                                        key={mesa.id}
                                        mesa={mesa}
                                        onClick={seleccionarMesa}
                                    />
                                ))}
                            </div>}
                        </div>
                    );
                })}
            </div>

            {seccionesActivas.length === 0 && <p className="rounded-2xl bg-white p-6 text-slate-500">No hay áreas activas. Crea o activa una en Ajustes para comenzar.</p>}

            <AbrirMesaModal
                open={modalAbierto}
                mesa={mesaSeleccionada}
                comensales={comensales}
                onChangeComensales={setComensales}
                onClose={cerrarModal}
                onConfirm={confirmarAbrirMesa}
                error={error}
                onReservar={() => {
                    if (!mesaSeleccionada) return;
                    setReservaMesaId(mesaSeleccionada.id); cerrarModal();
                }}
            />
            {mesaReserva && <ReservaMesaModal key={mesaReserva.id} mesa={mesaReserva}
                onClose={() => setReservaMesaId(null)}
                onComplete={(texto) => { setReservaMesaId(null); setMensaje(texto); }}
                onLlegada={(mesa) => {
                    setReservaMesaId(null);
                    navigate(`/ordenes/${mesa.id}`, { state: { mesa, comensales: mesa.comensales } });
                }} />}
        </section>
    );
}
