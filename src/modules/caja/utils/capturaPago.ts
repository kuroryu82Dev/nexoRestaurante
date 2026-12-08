import type { MetodoPago } from '../types/pago.types';

export type CampoImporte = 'propina' | 'efectivo' | 'tarjeta';
export type CampoCaptura = CampoImporte | 'referencia';

export function resolverCampoCaptura(campo: CampoCaptura, metodo: MetodoPago): CampoCaptura {
    if (campo === 'referencia' && metodo !== 'EFECTIVO') return campo;
    if (metodo === 'TARJETA') return 'propina';
    if (campo === 'referencia' || (campo === 'tarjeta' && metodo !== 'MIXTO')) return 'efectivo';
    return campo;
}

// Las referencias conservan ceros iniciales y editan en la posición del cursor.
export function editarReferencia(valor: string, tecla: string, inicio = valor.length, fin = inicio) {
    if (tecla === 'LIMPIAR') return { valor: '', cursor: 0 };
    const desde = tecla === 'BORRAR' && inicio === fin ? Math.max(0, inicio - 1) : inicio;
    const entrada = tecla === 'BORRAR' ? '' : tecla;
    const nuevo = valor.slice(0, desde) + entrada + valor.slice(fin);
    if (nuevo.length > 100) return { valor, cursor: inicio };
    return { valor: nuevo, cursor: desde + entrada.length };
}
