export function errMsg(e: any): string {
  if (e?.status === 0) return 'No hay conexión con el servidor. Verifica que el backend esté ejecutándose.';
  return e?.error?.message ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.';
}

export function iniciales(nombre: string): string {
  const partes = nombre.replace(',', ' ').split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase();
}

/** Valor para <input type="datetime-local"> en hora local. */
export function ahoraLocalInput(offsetMin = 0): string {
  const d = new Date(Date.now() + offsetMin * 60000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
