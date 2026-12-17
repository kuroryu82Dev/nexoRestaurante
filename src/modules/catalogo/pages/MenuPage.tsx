import { useState, type FormEvent } from 'react';
import { useCatalogoStore } from '../store/catalogo.store';
import type { Producto, EstacionDestino } from '../types/producto.types';
import type { Categoria } from '../types/categoria.types';
import type { Modificador, TipoModificador } from '../types/modificador.types';
import { CostoProducto } from '../../inventario/components/CostoProducto';

const campo = 'mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-3';
const boton = 'min-h-11 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white';

export function MenuPage() {
    const { productos, categorias, modificadores, guardarProducto, guardarCategoria, guardarModificador } = useCatalogoStore();
    const [tab, setTab] = useState<'Productos' | 'Categorías' | 'Modificadores'>('Productos');
    const [producto, setProducto] = useState<Producto | null>(null);
    const [categoria, setCategoria] = useState<Categoria | null>(null);
    const [modificador, setModificador] = useState<Modificador | null>(null);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const guardar = (e: FormEvent, accion: () => void) => {
        e.preventDefault(); setError(''); setMensaje('');
        try { accion(); setProducto(null); setCategoria(null); setModificador(null); setMensaje('Cambios guardados. Se aplicarán a los nuevos consumos.'); }
        catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    };
    const cerrar = () => { setProducto(null); setCategoria(null); setModificador(null); setError(''); };
    return <section className="space-y-5 p-4 md:p-6">
        <div><h1 className="text-3xl font-bold">Menú</h1><p className="text-slate-500">Productos, categorías y modificadores</p></div>
        <div className="flex flex-wrap gap-3">{(['Productos', 'Categorías', 'Modificadores'] as const).map((t) => <button type="button" key={t} aria-pressed={tab === t} onClick={() => { setTab(t); cerrar(); setMensaje(''); }} className={`min-h-11 rounded-xl px-4 py-2 ${tab === t ? 'bg-slate-900 text-white' : 'bg-white'}`}>{t}</button>)}</div>
        {mensaje && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">{mensaje}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
        {tab === 'Productos' && <>
            <button type="button" className={boton} onClick={() => { cerrar(); setProducto({ id: crypto.randomUUID(), nombre: '', precio: 0, categoriaId: categorias[0]?.id ?? '', tipo: 'NORMAL', estacionDestino: 'COCINA', modificadoresIds: [], disponible: true, activo: true, controlaInventario: false, requiereComanda: true, tiempoPreparacionMinutos: 0 }); }}>Nuevo producto</button>
            {producto && <form className="grid max-w-3xl gap-4 rounded-2xl bg-white p-5 md:grid-cols-2" onSubmit={(e) => guardar(e, () => guardarProducto(producto))}>
                <h2 className="text-xl font-bold md:col-span-2">Editar producto</h2>
                <div className="md:col-span-2"><CostoProducto productoId={producto.id} /></div>
                <label>Nombre<input autoFocus required maxLength={100} className={campo} value={producto.nombre} onChange={(e) => setProducto({ ...producto, nombre: e.target.value })} /></label>
                <label>Precio<input required type="number" min="0" max="99999999.99" step="0.01" className={campo} value={producto.precio} onChange={(e) => setProducto({ ...producto, precio: e.target.value === '' ? NaN : Number(e.target.value) })} /></label>
                <label>Categoría<select required className={campo} value={producto.categoriaId} onChange={(e) => setProducto({ ...producto, categoriaId: e.target.value })}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}{!c.activa ? ' (inactiva)' : ''}</option>)}</select></label>
                <label>Estación<select className={campo} value={producto.estacionDestino} onChange={(e) => setProducto({ ...producto, estacionDestino: e.target.value as EstacionDestino })}>{['COCINA', 'BARRA', 'POSTRES', 'CAFETERIA'].map((s) => <option key={s}>{s}</option>)}</select></label>
                <label className="md:col-span-2">Descripción<textarea className={campo} value={producto.descripcion ?? ''} onChange={(e) => setProducto({ ...producto, descripcion: e.target.value })} /></label>
                <label className="md:col-span-2">Imagen del producto (URL opcional)<input maxLength={2048} className={campo} placeholder="https://… o /imagenes/platillo.jpg" value={producto.imagenUrl ?? ''} onChange={(e) => setProducto({ ...producto, imagenUrl: e.target.value })} /><span className="mt-1 block text-sm text-slate-500">Se mostrará al consultar la receta vinculada.</span></label>
                <label>Tiempo de preparación (minutos)<input type="number" required min="0" step="1" className={campo} value={producto.tiempoPreparacionMinutos} onChange={(e) => setProducto({ ...producto, tiempoPreparacionMinutos: Number(e.target.value) })} /></label>
                <div className="flex flex-wrap items-center gap-4">
                    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={producto.activo} onChange={(e) => setProducto({ ...producto, activo: e.target.checked })} />Activo</label>
                    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={producto.disponible} onChange={(e) => setProducto({ ...producto, disponible: e.target.checked })} />Disponible</label>
                    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={producto.requiereComanda} onChange={(e) => setProducto({ ...producto, requiereComanda: e.target.checked })} />Requiere comanda</label>
                </div>
                <fieldset className="md:col-span-2"><legend className="font-semibold">Modificadores permitidos</legend><div className="flex flex-wrap gap-3">{modificadores.map((m) => <label key={m.id} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={producto.modificadoresIds.includes(m.id)} onChange={(e) => setProducto({ ...producto, modificadoresIds: e.target.checked ? [...producto.modificadoresIds, m.id] : producto.modificadoresIds.filter((id) => id !== m.id) })} />{m.nombre}{!m.activo ? ' (inactivo)' : ''}</label>)}</div></fieldset>
                <div className="flex gap-3 md:col-span-2"><button className={boton}>Guardar producto</button><button type="button" onClick={cerrar} className="min-h-11 px-4">Cancelar</button></div>
            </form>}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{productos.map((p) => <article key={p.id} className="space-y-2 rounded-2xl bg-white p-5 shadow"><h2 className="text-xl font-bold">{p.nombre}</h2><p>${p.precio.toFixed(2)} · {categorias.find((c) => c.id === p.categoriaId)?.nombre}</p><p className="text-sm text-slate-500">{p.activo ? p.disponible ? 'Disponible' : 'Agotado' : 'Inactivo'} · {p.estacionDestino}</p><button type="button" className={boton} onClick={() => { cerrar(); setProducto({ ...p, modificadoresIds: [...p.modificadoresIds] }); }}>Editar</button></article>)}</div>
        </>}
        {tab === 'Categorías' && <>
            <button type="button" className={boton} onClick={() => { cerrar(); setCategoria({ id: crypto.randomUUID(), nombre: '', activa: true, orden: categorias.length + 1 }); }}>Nueva categoría</button>
            {categoria && <form className="max-w-xl space-y-4 rounded-2xl bg-white p-5" onSubmit={(e) => guardar(e, () => guardarCategoria(categoria))}>
                <label>Nombre<input autoFocus required maxLength={100} className={campo} value={categoria.nombre} onChange={(e) => setCategoria({ ...categoria, nombre: e.target.value })} /></label>
                <label>Orden<input required type="number" min="0" step="1" className={campo} value={categoria.orden} onChange={(e) => setCategoria({ ...categoria, orden: Number(e.target.value) })} /></label>
                <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={categoria.activa} onChange={(e) => setCategoria({ ...categoria, activa: e.target.checked })} />Activa</label>
                <p className="text-sm text-slate-500">Al desactivar una categoría, sus productos se ocultan de la captura.</p>
                <button className={boton}>Guardar categoría</button><button type="button" onClick={cerrar} className="min-h-11 px-4">Cancelar</button>
            </form>}
            {categorias.slice().sort((a, b) => a.orden - b.orden).map((c) => <article key={c.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-5"><p>{c.nombre} · {c.activa ? 'Activa' : 'Inactiva'}</p><button type="button" className={boton} onClick={() => { cerrar(); setCategoria({ ...c }); }}>Editar</button></article>)}
        </>}
        {tab === 'Modificadores' && <>
            <button type="button" className={boton} onClick={() => { cerrar(); setModificador({ id: crypto.randomUUID(), nombre: '', precio: 0, grupo: 'extras', tipo: 'CHECKBOX', obligatorio: false, activo: true }); }}>Nuevo modificador</button>
            {modificador && <form className="grid max-w-3xl gap-4 rounded-2xl bg-white p-5 md:grid-cols-2" onSubmit={(e) => guardar(e, () => guardarModificador(modificador))}>
                <label>Nombre<input autoFocus required maxLength={100} className={campo} value={modificador.nombre} onChange={(e) => setModificador({ ...modificador, nombre: e.target.value })} /></label>
                <label>Precio<input required type="number" min="0" max="99999999.99" step="0.01" className={campo} value={modificador.precio} onChange={(e) => setModificador({ ...modificador, precio: e.target.value === '' ? NaN : Number(e.target.value) })} /></label>
                <label>Grupo<input required className={campo} value={modificador.grupo} onChange={(e) => setModificador({ ...modificador, grupo: e.target.value })} /></label>
                <label>Tipo<select className={campo} value={modificador.tipo} onChange={(e) => setModificador({ ...modificador, tipo: e.target.value as TipoModificador })}>{['CHECKBOX', 'RADIO', 'CANTIDAD'].map((t) => <option key={t}>{t}</option>)}</select></label>
                <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={modificador.activo} onChange={(e) => setModificador({ ...modificador, activo: e.target.checked })} />Activo</label>
                <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={modificador.obligatorio} onChange={(e) => setModificador({ ...modificador, obligatorio: e.target.checked })} />Obligatorio</label>
                <div className="flex gap-3 md:col-span-2"><button className={boton}>Guardar modificador</button><button type="button" onClick={cerrar} className="min-h-11 px-4">Cancelar</button></div>
            </form>}
            {modificadores.map((m) => <article key={m.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-5"><div><p className="font-semibold">{m.nombre} · ${m.precio.toFixed(2)}</p><p className="text-sm text-slate-500">{m.grupo} · {m.tipo} · {m.activo ? 'Activo' : 'Inactivo'}</p></div><button type="button" className={boton} onClick={() => { cerrar(); setModificador({ ...m }); }}>Editar</button></article>)}
        </>}
    </section>;
}
