/*
|--------------------------------------------------------------------------
| Archivo: OrdenPage.tsx
|--------------------------------------------------------------------------
| Función:
| Pantalla principal de captura de orden.
| Layout optimizado para tablet: header y resumen visibles, con scroll
| interno en comensales, categorías y productos.
|--------------------------------------------------------------------------
| Módulo: Ordenes
| Sprint: 2.4
|--------------------------------------------------------------------------
*/

import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { categoriasMock } from '../../catalogo/data/categorias.mock';
import { modificadoresMock } from '../../catalogo/data/modificadores.mock';
import { productosMock } from '../../catalogo/data/productos.mock';

import { ComensalesPanel } from '../components/ComensalesPanel';
import { CategoriasPanel } from '../components/CategoriasPanel';
import { ProductosPanel } from '../components/ProductosPanel';
import { ProductoModal } from '../components/ProductoModal';
import { ResumenOrden } from '../components/ResumenOrden';

import { useOrdenStore } from '../store/orden.store';
import { useCajaStore } from '../../caja/store/caja.store';
import { useMesaStore } from '../../mesas/store/mesa.store';

import type { Producto } from '../../catalogo/types/producto.types';
import type { Modificador } from '../../catalogo/types/modificador.types';
import type {
    ModificadorSeleccionado,
    OrdenTipo,
    ProductoOrden,
} from '../types/orden.types';

export function OrdenPage() {
    const { mesaId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    const {
        ordenes,
        ordenActivaId,
        comensalSeleccionadoId,
        obtenerOrdenActiva,
        crearOrden,
        activarOrden,
        activarOrdenPorMesa,
        seleccionarComensal,
        agregarProducto,
        actualizarProducto,
        cancelarProducto,
        duplicarProducto,
        calcularTotalOrdenActiva,
    } = useOrdenStore();

    const { actualizarTotalMesa } = useMesaStore();

    const state = location.state as {
        mesa?: {
            id: string;
            seccionId: string;
            nombreVisual: string;
            seccionNombre: string;
        };
        comensales?: number;
        tipo?: OrdenTipo;
        ordenId?: string;
    };

    const ordenActiva = obtenerOrdenActiva();
    const cuentas = useCajaStore((state) => state.cuentas);
    const ordenBloqueada = ordenActiva?.estado === 'CUENTA' || ordenActiva?.estado === 'PAGADA'
        || cuentas.some((c) => c.ordenId === ordenActiva?.id && c.estado !== 'CANCELADA' && c.estado !== 'REEMPLAZADA');

    const [categoriaSeleccionada, setCategoriaSeleccionada] =
        useState(categoriasMock[0]?.id ?? '');

    const [productoSeleccionado, setProductoSeleccionado] =
        useState<Producto | null>(null);

    const [modalProductoAbierto, setModalProductoAbierto] = useState(false);

    const [modoProductoModal, setModoProductoModal] =
        useState<'CREAR' | 'EDITAR'>('CREAR');

    const [productoOrdenEditando, setProductoOrdenEditando] =
        useState<ProductoOrden | null>(null);

    const [comensalEditandoId, setComensalEditandoId] =
        useState<string | null>(null);

    const [mensajeError, setMensajeError] = useState('');

    const volver = () => {
        if (ordenActiva?.tipo === 'PARA_LLEVAR') {
            navigate('/para-llevar');
            return;
        }

        navigate('/mesas');
    };

    useEffect(() => {
        const tipoOrden = state?.tipo ?? 'COMER_AQUI';

        if (tipoOrden === 'PARA_LLEVAR') {
            if (state?.ordenId) {
                activarOrden(state.ordenId);
                return;
            }

            crearOrden({
                tipo: 'PARA_LLEVAR',
                cantidadComensales: 1,
            });

            return;
        }

        if (!mesaId) return;

        const ordenExistente = activarOrdenPorMesa(mesaId);

        if (ordenExistente) return;

        crearOrden({
            mesaId: state?.mesa?.id ?? mesaId,
            seccionId: state?.mesa?.seccionId,
            tipo: 'COMER_AQUI',
            cantidadComensales: state?.comensales ?? 1,
        });
    }, [
        mesaId,
        state?.mesa?.id,
        state?.mesa?.seccionId,
        state?.tipo,
        state?.ordenId,
        state?.comensales,
        activarOrden,
        activarOrdenPorMesa,
        crearOrden,
    ]);

    useEffect(() => {
        if (!mesaId || !ordenActiva) return;

        actualizarTotalMesa(mesaId, calcularTotalOrdenActiva());
    }, [
        mesaId,
        ordenes,
        ordenActiva,
        calcularTotalOrdenActiva,
        actualizarTotalMesa,
    ]);

    const productosFiltrados = useMemo(() => {
        return productosMock.filter(
            (producto) =>
                producto.categoriaId === categoriaSeleccionada &&
                producto.disponible &&
                producto.activo
        );
    }, [categoriaSeleccionada]);

    const modificadoresProducto = useMemo<Modificador[]>(() => {
        if (!productoSeleccionado) return [];

        return modificadoresMock.filter((modificador) =>
            productoSeleccionado.modificadoresIds.includes(modificador.id)
        );
    }, [productoSeleccionado]);

    const limpiarMensajeError = () => {
        if (mensajeError) setMensajeError('');
    };

    const abrirProducto = (producto: Producto) => {
        limpiarMensajeError();

        setModoProductoModal('CREAR');
        setProductoSeleccionado(producto);
        setProductoOrdenEditando(null);
        setComensalEditandoId(null);
        setModalProductoAbierto(true);
    };

    const cerrarProducto = () => {
        setProductoSeleccionado(null);
        setProductoOrdenEditando(null);
        setComensalEditandoId(null);
        setModoProductoModal('CREAR');
        setModalProductoAbierto(false);
    };

    const editarProductoOrden = (params: {
        comensalId: string;
        productoOrden: ProductoOrden;
    }) => {
        limpiarMensajeError();

        const productoCatalogo = productosMock.find(
            (producto) => producto.id === params.productoOrden.productoId
        );

        if (!productoCatalogo) {
            setMensajeError('No se encontró el producto en el catálogo.');
            return;
        }

        setModoProductoModal('EDITAR');
        setProductoSeleccionado(productoCatalogo);
        setProductoOrdenEditando(params.productoOrden);
        setComensalEditandoId(params.comensalId);
        setModalProductoAbierto(true);
    };

    const confirmarProducto = (params: {
        cantidad: number;
        modificadores: ModificadorSeleccionado[];
        observaciones: string;
    }) => {
        if (!productoSeleccionado) return;

        if (modoProductoModal === 'EDITAR') {
            if (!productoOrdenEditando || !comensalEditandoId) return;

            actualizarProducto({
                comensalId: comensalEditandoId,
                productoOrdenId: productoOrdenEditando.id,
                cantidad: params.cantidad,
                modificadores: params.modificadores,
                observaciones: params.observaciones,
            });

            cerrarProducto();
            return;
        }

        if (!comensalSeleccionadoId) {
            setMensajeError('Seleccione un comensal antes de agregar productos.');
            return;
        }

        agregarProducto({
            comensalId: comensalSeleccionadoId,
            producto: productoSeleccionado,
            cantidad: params.cantidad,
            modificadores: params.modificadores,
            observaciones: params.observaciones,
        });

        cerrarProducto();
    };

    const totalOrden = calcularTotalOrdenActiva();

    const tituloOrden =
        ordenActiva?.tipo === 'PARA_LLEVAR'
            ? `${ordenActiva.folio} · ${ordenActiva.clienteNombre ?? 'Cliente'}`
            : state?.mesa?.nombreVisual ?? mesaId;

    const subtituloOrden =
        ordenActiva?.tipo === 'PARA_LLEVAR'
            ? ordenActiva.clienteTelefono
                ? `Tel: ${ordenActiva.clienteTelefono}`
                : 'Orden para llevar'
            : state?.mesa?.seccionNombre ?? 'Mesa';

    return (
        <div className="flex h-full max-h-screen flex-col overflow-hidden p-4">
            <div className="mb-3 shrink-0 rounded-2xl bg-white p-4 shadow">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <button
                            type="button"
                            onClick={volver}
                            className="mb-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                        >
                            ← Volver
                        </button>

                        <h1 className="text-2xl font-bold">{tituloOrden}</h1>

                        <p className="text-sm text-slate-500">{subtituloOrden}</p>

                        <p className="mt-1 text-[11px] text-slate-400">
                            Orden activa: {ordenActivaId ?? 'Sin orden'}
                        </p>
                    </div>

                    <div className="rounded-2xl bg-green-50 px-5 py-3 text-right">
                        <p className="text-xs font-semibold uppercase text-green-700">
                            Total Orden
                        </p>

                        <p className="text-3xl font-bold text-green-700">
                            ${totalOrden.toFixed(2)}
                        </p>
                    </div>
                </div>
            </div>

            {mensajeError && (
                <div className="mb-3 shrink-0 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
                    {mensajeError}
                </div>
            )}

            {ordenBloqueada && (
                <div className="mb-3 shrink-0 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                    La orden tiene cuentas generadas. Para modificar productos, vuelve a captura desde Caja antes de registrar pagos.
                    <button type="button" onClick={() => navigate('/pagos')} className="ml-3 min-h-11 rounded-xl bg-amber-200 px-4 font-semibold">Ir a Caja</button>
                </div>
            )}
            <fieldset disabled={ordenBloqueada} className="flex min-h-0 min-w-0 flex-1 flex-col disabled:opacity-60">
                <div className="grid min-h-0 flex-1 grid-cols-12 gap-3 overflow-hidden">
                    <div className="col-span-2 min-h-0 overflow-y-auto rounded-2xl">
                        <ComensalesPanel
                            comensales={ordenActiva?.comensales ?? []}
                            seleccionado={comensalSeleccionadoId}
                            onSeleccionar={(comensalId) => {
                                limpiarMensajeError();
                                seleccionarComensal(comensalId);
                            }}
                        />
                    </div>

                    <div className="col-span-3 min-h-0 overflow-y-auto rounded-2xl">
                        <CategoriasPanel
                            categorias={categoriasMock}
                            seleccionada={categoriaSeleccionada}
                            onSeleccionar={setCategoriaSeleccionada}
                        />
                    </div>

                    <div className="col-span-7 min-h-0 overflow-y-auto rounded-2xl">
                        <ProductosPanel
                            productos={productosFiltrados}
                            onSeleccionarProducto={abrirProducto}
                        />
                    </div>
                </div>

                <div className="shrink-0">
                    <ResumenOrden
                        orden={ordenActiva}
                        total={totalOrden}
                        onCancelarProducto={cancelarProducto}
                        onEditarProducto={editarProductoOrden}
                        onDuplicarProducto={duplicarProducto}
                    />
                </div>

            </fieldset>

            {modalProductoAbierto && !ordenBloqueada && (
                <ProductoModal
                    open
                    modo={modoProductoModal}
                    producto={productoSeleccionado}
                    productoOrden={productoOrdenEditando}
                    modificadores={modificadoresProducto}
                    onClose={cerrarProducto}
                    onConfirm={confirmarProducto}
                />
            )}
        </div>
    );
}