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

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { MesaCard } from '../components/MesaCard';
import { AbrirMesaModal } from '../components/AbrirMesaModal';
import { useMesaStore } from '../store/mesa.store';

import type { Mesa } from '../types/mesa.types';

interface Seccion {
    id: string;
    nombre: string;
    orden: number;
    activa: boolean;
}

const seccionesMock: Seccion[] = [
    { id: 'salon', nombre: 'Salón', orden: 1, activa: true },
    { id: 'terraza-1', nombre: 'Terraza 1', orden: 2, activa: true },
    { id: 'terraza-2', nombre: 'Terraza 2', orden: 3, activa: true },
    { id: 'barra', nombre: 'Barra', orden: 4, activa: true },
];

const mesasMock: Mesa[] = [
    {
        id: 'salon-1',
        seccionId: 'salon',
        seccionNombre: 'Salón',
        numero: 1,
        nombreVisual: 'Mesa 01',
        capacidad: 4,
        estado: 'LIBRE',
        comensales: 0,
        total: 0,
        posicion: { x: 40, y: 80 },
        dimension: { width: 120, height: 90 },
        forma: 'CUADRADA',
    },
    {
        id: 'salon-2',
        seccionId: 'salon',
        seccionNombre: 'Salón',
        numero: 2,
        nombreVisual: 'Mesa 02',
        capacidad: 4,
        estado: 'LIBRE',
        comensales: 0,
        total: 0,
        posicion: { x: 190, y: 80 },
        dimension: { width: 120, height: 90 },
        forma: 'CUADRADA',
    },
    {
        id: 'terraza-1-1',
        seccionId: 'terraza-1',
        seccionNombre: 'Terraza 1',
        numero: 1,
        nombreVisual: 'Mesa 01',
        capacidad: 4,
        estado: 'LIBRE',
        comensales: 0,
        total: 0,
        posicion: { x: 40, y: 80 },
        dimension: { width: 120, height: 90 },
        forma: 'REDONDA',
    },
    {
        id: 'terraza-1-2',
        seccionId: 'terraza-1',
        seccionNombre: 'Terraza 1',
        numero: 2,
        nombreVisual: 'Mesa 02',
        capacidad: 6,
        estado: 'LIBRE',
        comensales: 0,
        total: 0,
        posicion: { x: 190, y: 80 },
        dimension: { width: 140, height: 90 },
        forma: 'RECTANGULAR',
    },
    {
        id: 'terraza-2-1',
        seccionId: 'terraza-2',
        seccionNombre: 'Terraza 2',
        numero: 1,
        nombreVisual: 'Mesa 01',
        capacidad: 4,
        estado: 'LIBRE',
        comensales: 0,
        total: 0,
        posicion: { x: 40, y: 80 },
        dimension: { width: 120, height: 90 },
        forma: 'CUADRADA',
    },
    {
        id: 'barra-1',
        seccionId: 'barra',
        seccionNombre: 'Barra',
        numero: 1,
        nombreVisual: 'Lugar 01',
        capacidad: 1,
        estado: 'LIBRE',
        comensales: 0,
        total: 0,
        posicion: { x: 40, y: 80 },
        dimension: { width: 100, height: 70 },
        forma: 'RECTANGULAR',
    },
];

export function MesasPage() {
    const navigate = useNavigate();

    const { mesas, setMesas, abrirMesa } = useMesaStore();

    const [seccionSeleccionada, setSeccionSeleccionada] =
        useState<string>('todas');

    const [mesaSeleccionada, setMesaSeleccionada] =
        useState<Mesa | null>(null);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [comensales, setComensales] = useState(1);

    useEffect(() => {
        if (mesas.length === 0) {
            setMesas(mesasMock);
        }
    }, [mesas.length, setMesas]);

    const seccionesActivas = useMemo(() => {
        return seccionesMock
            .filter((seccion) => seccion.activa)
            .sort((a, b) => a.orden - b.orden);
    }, []);

    const mesasFiltradas = useMemo(() => {
        if (seccionSeleccionada === 'todas') {
            return mesas;
        }

        return mesas.filter((mesa) => mesa.seccionId === seccionSeleccionada);
    }, [seccionSeleccionada, mesas]);

    const seccionesParaMostrar = useMemo(() => {
        if (seccionSeleccionada === 'todas') {
            return seccionesActivas;
        }

        return seccionesActivas.filter(
            (seccion) => seccion.id === seccionSeleccionada
        );
    }, [seccionSeleccionada, seccionesActivas]);

    const seleccionarMesa = (mesa: Mesa) => {
        setMesaSeleccionada(mesa);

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

        abrirMesa(mesaSeleccionada.id, comensales);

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
                        Selecciona una sección y administra las mesas del restaurante.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow hover:bg-blue-700"
                    >
                        Unir / Dividir mesas
                    </button>
                </div>
            </div>

            <div className="mb-5 flex flex-wrap gap-3">
                <button
                    type="button"
                    onClick={() => setSeccionSeleccionada('todas')}
                    className={`rounded-full px-5 py-2 text-sm font-semibold transition ${seccionSeleccionada === 'todas'
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                >
                    Todas
                </button>

                {seccionesActivas.map((seccion) => (
                    <button
                        type="button"
                        key={seccion.id}
                        onClick={() => setSeccionSeleccionada(seccion.id)}
                        className={`rounded-full px-5 py-2 text-sm font-semibold transition ${seccionSeleccionada === seccion.id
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
                {seccionesParaMostrar.map((seccion) => {
                    const mesasDeSeccion = mesasFiltradas
                        .filter((mesa) => mesa.seccionId === seccion.id)
                        .sort((a, b) => a.numero - b.numero);

                    if (mesasDeSeccion.length === 0) {
                        return null;
                    }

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

                            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                                {mesasDeSeccion.map((mesa) => (
                                    <MesaCard
                                        key={mesa.id}
                                        mesa={mesa}
                                        onClick={seleccionarMesa}
                                    />
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            <AbrirMesaModal
                open={modalAbierto}
                mesa={mesaSeleccionada}
                comensales={comensales}
                onChangeComensales={setComensales}
                onClose={cerrarModal}
                onConfirm={confirmarAbrirMesa}
            />
        </section>
    );
}