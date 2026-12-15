/**
 * Native bridge for `plantdex://auth/...` email links (see `../auth-deep-link.ts`). Same contract as the other bridges here: the caller checks the build flags
 * as literals before importing this file, and outside a native shell it resolves to a no-op. It only hands each opened URL to the callback: the token in it is
 * never read, stored or logged here.
 */
export async function listenForAuthLinks(open: (url: string) => void): Promise<() => void> {
  const [{ Capacitor }, { App }] = await Promise.all([import('@capacitor/core'), import('@capacitor/app')]);
  if (!Capacitor.isNativePlatform()) return () => undefined;
  const launch = (await App.getLaunchUrl())?.url;
  if (launch) open(launch);
  const handle = await App.addListener('appUrlOpen', (event) => open(event.url));
  return () => void handle.remove();
}
