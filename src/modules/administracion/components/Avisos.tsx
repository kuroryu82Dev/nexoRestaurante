export function Avisos({ error, mensaje }: { error: string; mensaje: string }) {
    return <>{error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
        {mensaje && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">{mensaje}</p>}</>;
}
