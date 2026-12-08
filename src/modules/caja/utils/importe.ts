// Mantiene la captura como texto para conservar el punto decimal y los centavos.
export function editarImporte(valor: string, tecla: string): string {
    if (tecla === 'LIMPIAR') return '';
    if (tecla === 'BORRAR') return valor.slice(0, -1);
    if (!/^(\d|00|\.|,)$/.test(tecla)) return valor;
    const entrada = tecla === ',' ? '.' : tecla;
    const candidato = entrada === '.' && valor === '' ? '0.'
        : valor === '0' && entrada !== '.' ? entrada : valor + entrada;
    const normalizado = candidato.replace(/^0+(?=\d)/, '');
    return /^\d{1,8}(\.\d{0,2})?$/.test(normalizado) ? normalizado : valor;
}

export function esImporteValido(valor: string): boolean {
    return /^\d{1,8}(\.\d{0,2})?$/.test(valor) && Number.isFinite(Number(valor));
}
