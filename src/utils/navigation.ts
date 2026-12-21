export interface SafeGoBackRouter {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: any) => void;
}

/**
 * Safely navigates back if a navigation history entry exists;
 * otherwise replaces the current route with `fallbackHref`
 * to prevent React Navigation `GO_BACK` unhandled warnings.
 */
export function safeGoBack(
  router: SafeGoBackRouter,
  fallbackHref: string = '/education'
): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref as any);
  }
}
