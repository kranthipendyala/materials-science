// basePath is set in next.config.ts. Next.js auto-prefixes Link/Image/router
// paths, but does NOT prefix raw <a>, <img>, <link>, <script>, or fetch() —
// those need this helper.
export const BASE_PATH = '/materials-science';

export function withBase(path: string): string {
  if (!path.startsWith('/')) return `${BASE_PATH}/${path}`;
  return `${BASE_PATH}${path}`;
}
