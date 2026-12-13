/** Load the app logo so exported reports carry the HM Wallet brand. */
export async function loadPdfBrandLogo(): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = '/hm-wallet-logo.jpg';
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}
