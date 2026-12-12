import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function shareOrDownloadFile(blob: Blob, fileName: string, title: string, lang: 'si' | 'en'): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binaryString = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binaryString += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    const cachedFile = await Filesystem.writeFile({
      path: fileName,
      data: btoa(binaryString),
      directory: Directory.Cache,
    });
    await Share.share({
      title,
      text: title,
      url: cachedFile.uri,
      dialogTitle: lang === 'si' ? 'ගොනුව Share කරන්න' : 'Share file',
    });
    return 'shared';
  }

  const file = new File([blob], fileName, { type: blob.type });
  if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
    await navigator.share({ files: [file], title });
    return 'shared';
  }

  downloadBlob(blob, fileName);
  return 'downloaded';
}
