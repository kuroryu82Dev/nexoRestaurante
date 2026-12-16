import { useState } from 'react';
export function useAccionAdmin() {
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const ejecutar = (accion: () => unknown, texto = 'Cambios guardados.') => {
        setError(''); setMensaje('');
        try { accion(); setMensaje(texto); }
        catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la operación.'); }
    };
    return { error, mensaje, ejecutar, setError, setMensaje };
}
