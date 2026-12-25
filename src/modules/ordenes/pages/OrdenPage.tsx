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

import { useCatalogoStore } from '../../catalogo/store/catalogo.store';

import { ComensalesPanel } from '../components/ComensalesPanel';
import { CategoriasPanel } from '../components/CategoriasPanel';
import { ProductosPanel } from '../components/ProductosPanel';
import { ProductoModal } from '../components/ProductoModal';
import { ResumenOrden } from '../components/ResumenOrden';

import { useOrdenStore } from '../store/orden.store';
import { useCajaStore } from '../../caja/store/caja.store';
import { AgruparCuentasModal } from '../../caja/components/AgruparCuentasModal';
import { useMesaStore } from '../../mesas/store/mesa.store';
import { obtenerEstadoCaptura } from '../utils/estadoCaptura';
import { tienePermiso } from '../../administracion/store/admin.store';

import type { Producto } from '../../catalogo/types/producto.types';
import type { Modificador } from '../../catalogo/types/modificador.types';
import type {
    ModificadorSeleccionado,
    OrdenTipo,
    ProductoOrden,
} from '../types/orden.types';

export function OrdenPage() {
    const { productos, categorias, modificadores } = useCatalogoStore();
    const categoriasActivas = categorias.filter((c) => c.activa).sort((a, b) => a.orden - b.orden);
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
    const mesaActual = useMesaStore((store) => store.mesas.find((mesa) => mesa.id === mesaId));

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
    const estadoCaptura = obtenerEstadoCaptura(ordenActiva, cuentas);
    const ordenBloqueada = estadoCaptura.bloqueada;
    const puedeAgrupar = Boolean(ordenActiva && ordenActiva.estado !== 'PAGADA' && ordenActiva.estado !== 'CANCELADA');

    const [categoriaSeleccionada, setCategoriaSeleccionada] =
        useState(categoriasActivas[0]?.id ?? '');
    const categoriaActual = categoriasActivas.some((c) => c.id === categoriaSeleccionada) ? categoriaSeleccionada : categoriasActivas[0]?.id ?? '';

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
    const [solicitandoCuenta, setSolicitandoCuenta] = useState(false);
    const [agrupandoCuenta, setAgrupandoCuenta] = useState(false);
    const [mensaje, setMensaje] = useState('');

    const retomarCaptura = () => {
        if (!ordenActiva || !estadoCaptura.puedeRetomar) return;
        try {
            useCajaStore.getState().cancelarCuentasPendientesPorOrden(ordenActiva.id, 'El cliente solicita más productos');
            setMensajeError('');
            setMensaje('La cuenta pendiente se anuló. Puedes agregar productos y solicitar una nueva cuenta al terminar.');
        } catch (error) {
            setMensajeError(error instanceof Error ? error.message : 'No se pudo retomar la captura.');
        }
    };

    const solicitarCuenta = (porComensal: boolean) => {
        if (!ordenActiva) return;
        try {
            const caja = useCajaStore.getState();
            if (porComensal) caja.generarCuentasPorComensal(ordenActiva);
            else caja.generarCuentaCompleta(ordenActiva);
            setSolicitandoCuenta(false);
            if (tienePermiso('CAJA')) navigate(`/pagos?orden=${encodeURIComponent(ordenActiva.id)}`);
            else setMensaje('Cuenta solicitada. El personal de Caja puede continuar con el cobro.');
        } catch (error) {
            setMensajeError(error instanceof Error ? error.message : 'No se pudo solicitar la cuenta.');
            setSolicitandoCuenta(false);
        }
    };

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

        if (useMesaStore.getState().mesas.find((m) => m.id === mesaId)?.estado === 'RESERVADA') {
            navigate('/mesas', { replace: true });
            return;
        }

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
        navigate,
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
        return productos.filter(
            (producto) =>
                producto.categoriaId === categoriaActual &&
                producto.disponible &&
                producto.activo
        );
    }, [categoriaActual, productos]);

    const modificadoresProducto = useMemo<Modificador[]>(() => {
        if (!productoSeleccionado) return [];

        return modificadores.filter((modificador) =>
            modificador.activo && productoSeleccionado.modificadoresIds.includes(modificador.id)
        );
    }, [productoSeleccionado, modificadores]);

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

        if (params.productoOrden.enviadoACocina) {
            setMensajeError('Cancela el producto enviado y agrega uno nuevo para cambiar la preparación.');
            return;
        }
        const productoCatalogo = productos.find(
            (producto) => producto.id === params.productoOrden.productoId
        );

        if (!productoCatalogo) {
            setMensajeError('No se encontró el producto en el catálogo.');
            return;
        }

        setModoProductoModal('EDITAR');
        setProductoSeleccionado({ ...productoCatalogo, precio: params.productoOrden.precioBase });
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
            : mesaActual?.nombreVisual ?? state?.mesa?.nombreVisual ?? mesaId;

    const subtituloOrden =
        ordenActiva?.tipo === 'PARA_LLEVAR'
            ? ordenActiva.clienteTelefono
                ? `Tel: ${ordenActiva.clienteTelefono}`
                : 'Orden para llevar'
            : mesaActual?.seccionNombre ?? state?.mesa?.seccionNombre ?? 'Mesa';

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
                        {estadoCaptura.motivo === 'EN_SERVICIO' && <p className="mt-1 text-sm font-semibold text-green-700">En servicio · Puedes agregar más productos</p>}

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
            {mensaje && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-green-800">{mensaje}</p>}

            {ordenBloqueada && ordenActiva && (
                <div className="mb-3 shrink-0 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                    <p>{estadoCaptura.motivo === 'CUENTA_SOLICITADA'
                        ? 'La cuenta ya fue solicitada. Si el cliente pide algo más, puedes anular la cuenta pendiente y seguir agregando productos desde aquí.'
                        : estadoCaptura.motivo === 'CON_PAGOS'
                            ? 'La orden ya tiene pagos registrados. No se puede modificar el consumo cobrado.'
                            : 'Esta orden está cerrada.'}</p>
                    <div className="mt-2 flex flex-wrap gap-3">
                        {puedeAgrupar && <button type="button" onClick={() => setAgrupandoCuenta(true)} className="min-h-11 rounded-xl bg-indigo-700 px-4 font-semibold text-white">Agrupar comensales pendientes</button>}
                        {estadoCaptura.puedeRetomar && <button type="button" onClick={retomarCaptura} className="min-h-11 rounded-xl bg-blue-700 px-4 font-semibold text-white">Agregar más productos</button>}
                        {tienePermiso('CAJA') && <button type="button" onClick={() => navigate(`/pagos?orden=${encodeURIComponent(ordenActiva.id)}`)} className="min-h-11 rounded-xl bg-amber-200 px-4 font-semibold">Ver cuenta en Caja</button>}
                    </div>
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
                            categorias={categoriasActivas}
                            seleccionada={categoriaActual}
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
                        onSolicitarCuenta={() => { setMensajeError(''); setSolicitandoCuenta(true); }}
                        onEnviarCocina={() => {
                            try {
                                if (!ordenActiva) return;
                                const cantidad = useOrdenStore.getState().enviarACocina(ordenActiva.id);
                                setMensajeError('');
                                setMensaje(`${cantidad} productos enviados a cocina.`);
                            } catch (error) {
                                setMensajeError(error instanceof Error ? error.message : 'No se pudo enviar a cocina.');
                            }
                        }}
                        onCancelarProducto={cancelarProducto}
                        onEditarProducto={editarProductoOrden}
                        onDuplicarProducto={duplicarProducto}
                    />
                </div>

            </fieldset>

            {solicitandoCuenta && !ordenBloqueada && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <section role="dialog" aria-modal="true" aria-labelledby="titulo-cuenta" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6" onKeyDown={(event) => { if (event.key === 'Escape') setSolicitandoCuenta(false); }}>
                    <h2 id="titulo-cuenta" className="text-xl font-bold">Solicitar cuenta</h2>
                    <p>Elige cómo cobrar {ordenActiva?.folio}. La captura se bloqueará hasta regresar desde Caja.</p>
                    <div className="flex flex-col gap-3">
                        <button autoFocus type="button" onClick={() => solicitarCuenta(false)} className="min-h-11 rounded-xl bg-green-700 p-3 font-semibold text-white">Cuenta completa</button>
                        <button type="button" onClick={() => solicitarCuenta(true)} className="min-h-11 rounded-xl bg-blue-700 p-3 font-semibold text-white">Por comensal</button>
                        <button type="button" onClick={() => { setSolicitandoCuenta(false); setAgrupandoCuenta(true); }} className="min-h-11 rounded-xl bg-indigo-700 p-3 font-semibold text-white">Agrupar comensales</button>
                        <button type="button" onClick={() => setSolicitandoCuenta(false)} className="min-h-11 rounded-xl bg-slate-100 p-3">Cancelar</button>
                    </div>
                </section>
            </div>}

            {agrupandoCuenta && ordenActiva && puedeAgrupar && <AgruparCuentasModal
                orden={ordenActiva} cuentas={cuentas.filter((c) => c.ordenId === ordenActiva.id && c.estado !== 'REEMPLAZADA' && c.estado !== 'CANCELADA')}
                onClose={() => setAgrupandoCuenta(false)} onConfirm={() => {
                    setAgrupandoCuenta(false);
                    if (tienePermiso('CAJA')) navigate(`/pagos?orden=${encodeURIComponent(ordenActiva.id)}`);
                    else setMensaje('Cuentas agrupadas solicitadas. El personal de Caja puede continuar con el cobro.');
                }} />}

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
