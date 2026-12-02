import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import i18next from 'i18next';
import { ItemSelect, keyOf } from '@/components/item-select';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { api, isExpired, type CatalogItem, type NotifySettings, type SelectedItem, type UserSettings } from '@/lib/api';

/** Ссылка не найдена или истекла — уводим на главную (replace, без записи в историю). */
function leaveIfExpired(e: unknown): boolean {
  if (!isExpired(e)) return false;
  window.location.replace('/');
  return true;
}

export function SettingsPage({ token }: { token: string }) {
  const { t } = useTranslation();
  const [data, setData] = useState<UserSettings | null>(null);
  const [items, setItems] = useState<SelectedItem[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [busy, setBusy] = useState(false); // мутация в полёте — форма дизейблится
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .user(token)
      .then((json) => {
        setData(json);
        setItems(json.items);
      })
      .catch((e) => {
        if (!leaveIfExpired(e)) setError(i18next.t('errors.load_settings'));
      });
  }, [token]);

  // Каталог предметов грузим один раз.
  useEffect(() => {
    api
      .catalog()
      .then(setCatalog)
      .catch(() => setError(i18next.t('errors.load_catalog')));
  }, []);

  // Явно задаём значение (а не «переключаем»), поэтому повторный запрос безопасен.
  // Обновляем только флаги — несохранённый список предметов не трогаем.
  async function setNotify(key: keyof NotifySettings, value: boolean) {
    if (!data || busy) return;
    const prev = data.user;
    setData({ ...data, user: { ...prev, [key]: value } }); // оптимистично
    setBusy(true);
    setError(null);
    try {
      const res = await api.updateSettings(token, { [key]: value });
      setData((d) => (d ? { ...d, user: res.user } : d));
    } catch (e) {
      if (leaveIfExpired(e)) return;
      setData((d) => (d ? { ...d, user: prev } : d)); // откат
      setError(t('errors.save_setting'));
    } finally {
      setBusy(false);
    }
  }

  async function saveItems() {
    setBusy(true);
    setError(null);
    try {
      await api.saveItems(token, items);
      setData((d) => (d ? { ...d, items } : d));
    } catch (e) {
      if (!leaveIfExpired(e)) setError(t('errors.save_items'));
    } finally {
      setBusy(false);
    }
  }

  // Есть ли несохранённые изменения в списке предметов (без учёта порядка).
  const itemsDirty = useMemo(() => {
    const saved = new Set((data?.items ?? []).map(keyOf));
    const local = new Set(items.map(keyOf));
    return saved.size !== local.size || [...local].some((k) => !saved.has(k));
  }, [items, data]);

  // Первичная загрузка (и момент перед редиректом при ошибке) — скелетоны.
  if (!data) return error ? <ErrorScreen message={error} /> : <SettingsSkeleton />;

  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <h2 className="text-base font-semibold uppercase">{t('settings.title')}</h2>

      {error && (
        <p role="alert" className="border border-destructive/50 px-3 py-2 text-destructive">
          {error}
        </p>
      )}

      <section className="space-y-2">
        <ToggleRow
          label={t('settings.coupons')}
          active={data.user.notifyCoupons}
          disabled={busy}
          onChange={(v) => void setNotify('notifyCoupons', v)}
        />
        <ToggleRow
          label={t('settings.queue')}
          active={data.user.notifyQueue}
          disabled={busy}
          onChange={(v) => void setNotify('notifyQueue', v)}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase">{t('settings.tracked')}</h3>
        <ItemSelect catalog={catalog} value={items} onChange={setItems} disabled={busy} />
        <div className="flex justify-end">
          <Button onClick={() => void saveItems()} disabled={busy || !itemsDirty}>
            {t('settings.save')}
          </Button>
        </div>
      </section>
    </div>
  );
}

function ToggleRow({
  label,
  active,
  disabled,
  onChange,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 border px-3 py-2">
      <span className="font-medium">{label}</span>
      <Switch checked={active} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

function ErrorScreen({ message }: { message: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={() => window.location.reload()}>
        {t('errors.retry')}
      </Button>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <Skeleton className="h-6 w-64" />
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="ml-auto h-10 w-36" />
      </div>
    </div>
  );
}
