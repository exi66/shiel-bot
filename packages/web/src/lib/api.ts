import ky, { HTTPError } from 'ky';
import { z } from 'zod';

const SelectedItem = z.object({ id: z.number(), lvl: z.number() });
/** Элемент каталога из GET /api/items (см. server/src/catalog.js). */
const CatalogItem = z.object({
  id: z.number(),
  enhancement_level: z.number(),
  name: z.string(),
  icon: z.string(),
  grade: z.number(),
});
const NotifySettings = z.object({ notifyCoupons: z.boolean(), notifyQueue: z.boolean() });
const UserSettings = z.object({
  link: z.object({ token: z.string(), expiredAt: z.number() }),
  user: NotifySettings,
  items: z.array(SelectedItem),
});

export type SelectedItem = z.infer<typeof SelectedItem>;
export type CatalogItem = z.infer<typeof CatalogItem>;
export type NotifySettings = z.infer<typeof NotifySettings>;
export type UserSettings = z.infer<typeof UserSettings>;

const server = ky.create({
  baseUrl: new URL('/api/', window.location.origin),
  timeout: 15_000,
  retry: { limit: 2 },
});

const userPath = (token: string) => `user/${encodeURIComponent(token)}`;

/** Ссылка настроек не найдена или истекла. */
export const isExpired = (e: unknown) => e instanceof HTTPError && e.response.status === 404;

export const api = {
  catalog: () => server.get('items').json(z.array(CatalogItem)),

  user: (token: string) => server.get(userPath(token)).json(UserSettings),

  saveItems: (token: string, items: SelectedItem[]) =>
    server.put(`${userPath(token)}/items`, { json: { items } }).json(z.object({ ok: z.literal(true) })),

  updateSettings: (token: string, patch: Partial<NotifySettings>) =>
    server
      .patch(`${userPath(token)}/settings`, { json: patch })
      .json(z.object({ ok: z.literal(true), user: NotifySettings })),
};
