export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** BOM di awal berkas membuat Excel membaca simbol µ dengan benar. */
export function downloadCsv(content: string, fileName: string): void {
  downloadBlob(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }), fileName);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
