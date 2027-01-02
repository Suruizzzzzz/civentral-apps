export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}): string {
  try {
    const url = new URL(path, 'https://transport.civentral.tech');
    const isInvitation =
      (url.protocol === 'https:' &&
        ['transport.civentral.tech', 'civentral.tech'].includes(url.hostname) &&
        url.pathname === '/driver-invitation.php') ||
      (url.protocol === 'civentralapps:' &&
        (url.hostname === 'driver-invitation' ||
          url.pathname === '/driver-invitation'));
    if (!isInvitation) return path;

    const params = new URLSearchParams(url.hash.slice(1) || url.search.slice(1));
    const id = params.get('invitation_id') ?? '';
    const token = params.get('token') ?? '';
    if (!/^[a-f0-9-]{36}$/i.test(id) || !/^[a-f0-9]{64}$/.test(token)) {
      return '/driver-invitation';
    }
    return `/driver-invitation?${new URLSearchParams({
      invitation_id: id,
      token,
    }).toString()}`;
  } catch {
    return '/driver-invitation';
  }
}
