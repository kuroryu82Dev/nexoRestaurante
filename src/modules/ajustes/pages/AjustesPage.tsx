import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react';
import { useMesaStore, type DatosMesa } from '../../mesas/store/mesa.store';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import { PlanoMesas } from '../../mesas/components/PlanoMesas';
import { buscarEspacio } from '../../mesas/utils/plano';
import { MesaConfiguracionForm } from '../components/MesaConfiguracionForm';
import type { Seccion } from '../../mesas/types/seccion.types';

const boton = 'min-h-11 rounded-xl px-4 py-2 font-semibold';
const campo = 'mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-3';

export function AjustesPage() {
    const { secciones, mesas, guardarSeccion, cambiarActividadSeccion, moverSeccion, guardarMesa, eliminarMesa } = useMesaStore();
    const ordenes = useOrdenStore((s) => s.ordenes);
    const [tab, setTab] = useState<'AREAS' | 'PLANO'>('AREAS');
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [formularioArea, setFormularioArea] = useState<{ id?: string; nombre: string; descripcion: string } | null>(null);
    const [areaId, setAreaId] = useState(secciones.find((s) => s.activa)?.id ?? secciones[0]?.id ?? '');
    const [mesaId, setMesaId] = useState<string | null>(null);
    const [nuevaMesa, setNuevaMesa] = useState<DatosMesa | null>(null);
    const ordenadas = secciones.slice().sort((a, b) => a.orden - b.orden);
    const area = ordenadas.find((s) => s.id === areaId) ?? ordenadas[0];
    const mesasArea = mesas.filter((m) => m.seccionId === area?.id);
    const mesaEditada = nuevaMesa ?? mesas.find((m) => m.id === mesaId && m.seccionId === area?.id);
    const bloqueadas = new Set(ordenes.filter((o) => o.estado !== 'PAGADA' && o.estado !== 'CANCELADA').flatMap((o) => o.mesaId ? [o.mesaId] : []));
    const mesaBloqueada = !area?.activa || (!nuevaMesa && (mesas.find((m) => m.id === mesaId)?.estado !== 'LIBRE' || bloqueadas.has(mesaId ?? '')));

    const ejecutar = (accion: () => void, texto: string) => {
        setError(''); setMensaje('');
        try { accion(); setMensaje(texto); }
        catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la operación.'); }
    };
    const editarArea = (seccion?: Seccion) => {
        setFormularioArea({ id: seccion?.id, nombre: seccion?.nombre ?? '', descripcion: seccion?.descripcion ?? '' });
        setError(''); setMensaje('');
    };
    const guardarArea = (event: FormEvent) => {
        event.preventDefault();
        if (!formularioArea) return;
        ejecutar(() => { guardarSeccion(formularioArea); setFormularioArea(null); }, 'Área guardada. Los cambios ya aparecen en Mesas.');
    };
    const agregarMesa = () => ejecutar(() => {
        if (!area?.activa) throw new Error('Activa el área antes de agregar mesas.');
        const numeros = new Set(mesasArea.map((m) => m.numero));
        let numero = 1;
        while (numeros.has(numero)) numero++;
        setMesaId(null);
        setNuevaMesa({ id: crypto.randomUUID(), seccionId: area.id, numero, nombreVisual: `Mesa ${String(numero).padStart(2, '0')}`,
            capacidad: 4, forma: 'CUADRADA', posicion: buscarEspacio(mesas, area.id), dimension: { width: 120, height: 120 } });
    }, 'Completa los datos y guarda la nueva mesa.');

    return <section className="space-y-5 p-4 md:p-6">
        <div><h1 className="text-3xl font-bold text-slate-900">Ajustes</h1><p className="mt-1 text-slate-500">Configura las áreas y la distribución de mesas de tu restaurante.</p></div>
        <div className="flex flex-wrap gap-3">
            {(['AREAS', 'PLANO'] as const).map((opcion) => <button key={opcion} type="button" aria-pressed={tab === opcion} onClick={() => { setTab(opcion); setError(''); setMensaje(''); }} className={`${boton} ${tab === opcion ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'}`}>{opcion === 'AREAS' ? 'Áreas' : 'Plano de mesas'}</button>)}
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
        {mensaje && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">{mensaje}</p>}

        {tab === 'AREAS' ? <>
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Áreas del restaurante</h2>
                <button type="button" onClick={() => editarArea()} className={`${boton} flex items-center gap-2 bg-blue-700 text-white`}><Plus size={18} />Nueva área</button>
            </div>
            {formularioArea && <form onSubmit={guardarArea} className="max-w-2xl space-y-4 rounded-2xl bg-white p-5 shadow">
                <h3 className="text-lg font-bold">{formularioArea.id ? 'Editar área' : 'Nueva área'}</h3>
                <label className="block">Nombre<input autoFocus required maxLength={60} className={campo} value={formularioArea.nombre} placeholder="Ej. Jardín" onChange={(e) => setFormularioArea({ ...formularioArea, nombre: e.target.value })} /></label>
                <label className="block">Descripción (opcional)<textarea maxLength={200} className={campo} value={formularioArea.descripcion} onChange={(e) => setFormularioArea({ ...formularioArea, descripcion: e.target.value })} /></label>
                <div className="flex gap-3"><button className={`${boton} bg-blue-700 text-white`}>Guardar área</button><button type="button" className={`${boton} bg-slate-100`} onClick={() => setFormularioArea(null)}>Cancelar</button></div>
            </form>}
            <p className="text-sm text-slate-500">El orden se refleja en Mesas. Las áreas inactivas conservan su plano y se ocultan durante el servicio. No se pueden desactivar con mesas ocupadas, reservadas o cuentas abiertas.</p>
            {!ordenadas.length && <p className="rounded-2xl bg-white p-6">Crea tu primera área para comenzar.</p>}
            <div className="space-y-3">{ordenadas.map((seccion, index) => {
                const cantidad = mesas.filter((m) => m.seccionId === seccion.id).length;
                return <article key={seccion.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><h3 className="break-words text-xl font-bold">{seccion.nombre}</h3><span className={`rounded-full px-3 py-1 text-xs font-semibold ${seccion.activa ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>{seccion.activa ? 'Activa' : 'Inactiva'}</span></div>
                        {seccion.descripcion && <p className="mt-1 break-words text-sm text-slate-500">{seccion.descripcion}</p>}<p className="mt-1 text-sm text-slate-500">{cantidad} mesas</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" disabled={index === 0} aria-label={`Subir ${seccion.nombre}`} className={`${boton} bg-slate-100 disabled:opacity-30`} onClick={() => ejecutar(() => moverSeccion(seccion.id, -1), 'Orden de áreas actualizado.')}><ArrowUp size={18} /></button>
                        <button type="button" disabled={index === ordenadas.length - 1} aria-label={`Bajar ${seccion.nombre}`} className={`${boton} bg-slate-100 disabled:opacity-30`} onClick={() => ejecutar(() => moverSeccion(seccion.id, 1), 'Orden de áreas actualizado.')}><ArrowDown size={18} /></button>
                        <button type="button" onClick={() => editarArea(seccion)} className={`${boton} flex items-center gap-2 bg-slate-100`}><Pencil size={16} />Editar</button>
                        <button type="button" onClick={() => { setAreaId(seccion.id); setMesaId(null); setNuevaMesa(null); setTab('PLANO'); setError(''); setMensaje(''); }} className={`${boton} bg-blue-50 text-blue-800`}>Ver plano</button>
                        <button type="button" onClick={() => ejecutar(() => cambiarActividadSeccion(seccion.id, !seccion.activa), seccion.activa ? 'Área desactivada. Su plano se conserva.' : 'Área activada. Ya aparece en Mesas.')} className={`${boton} ${seccion.activa ? 'bg-amber-50 text-amber-800' : 'bg-green-100 text-green-800'}`}>{seccion.activa ? 'Desactivar' : 'Activar'}</button>
                    </div>
                </article>;
            })}</div>
        </> : <>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <label className="min-w-48">Área<select value={area?.id ?? ''} onChange={(e) => { setAreaId(e.target.value); setMesaId(null); setNuevaMesa(null); setError(''); setMensaje(''); }} className={campo}>
                    {!ordenadas.length && <option value="">Sin áreas</option>}{ordenadas.map((s) => <option key={s.id} value={s.id}>{s.nombre}{s.activa ? '' : ' (inactiva)'}</option>)}
                </select></label>
                <button type="button" disabled={!area?.activa} onClick={agregarMesa} className={`${boton} flex items-center gap-2 bg-blue-700 text-white disabled:opacity-40`}><Plus size={18} />Agregar mesa</button>
            </div>
            <p className="text-sm text-slate-500">Arrastra una mesa libre para acomodarla. También puedes seleccionarla y usar las flechas o escribir su posición. Los movimientos se guardan al soltar; los demás cambios, con Guardar mesa.</p>
            {!area?.activa && <p className="rounded-xl bg-amber-50 p-4 text-amber-800">Activa un área desde la pestaña Áreas para configurar sus mesas.</p>}
            {area && <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
                <PlanoMesas mesas={mesasArea} editando seleccionadaId={mesaEditada?.id} bloqueadas={bloqueadas}
                    onSeleccionar={(mesa) => { setNuevaMesa(null); setMesaId(mesa.id); }}
                    onMover={area.activa ? (mesa, posicion) => ejecutar(() => guardarMesa({ ...mesa, posicion,
                        dimension: { ...mesa.dimension, height: mesa.forma === 'RECTANGULAR' ? mesa.dimension.height : mesa.dimension.width } }), 'Posición guardada.') : undefined} />
                {mesaEditada ? <MesaConfiguracionForm key={`${mesaEditada.id}-${mesaEditada.posicion.x}-${mesaEditada.posicion.y}`} mesa={mesaEditada} nueva={Boolean(nuevaMesa)} bloqueada={mesaBloqueada} secciones={ordenadas}
                    onGuardar={(datos) => ejecutar(() => { guardarMesa(datos); setAreaId(datos.seccionId); setNuevaMesa(null); setMesaId(null); }, 'Mesa guardada. Ya está disponible en Mesas.')}
                    onEliminar={() => { if (window.confirm(`¿Eliminar ${mesaEditada.nombreVisual} del plano?`)) ejecutar(() => { eliminarMesa(mesaEditada.id); setMesaId(null); }, 'Mesa eliminada del plano.'); }}
                    onCancelar={() => { setNuevaMesa(null); setMesaId(null); }} />
                    : <p className="rounded-2xl bg-white p-5 text-slate-500">Selecciona una mesa para editar su número, nombre, capacidad, forma y tamaño, o agrega una nueva.</p>}
            </div>}
        </>}
    </section>;
}
