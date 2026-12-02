import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { CatalogItem, SelectedItem } from '@/lib/api';
import { cn } from '@/lib/utils';

const ICON_BASE = 'https://cdn.bdolytics.com/img/';
const ROW_HEIGHT = 40;

interface Option extends SelectedItem {
  key: string;
  icon: string;
  grade: number;
  label: string;
  search: string;
}

/** Цвета качества предмета, как в игре: не часть темы. */
const GRADES: Record<number, { text: string; border: string }> = {
  3: { text: 'text-yellow-600 dark:text-yellow-500', border: 'border-yellow-500/60' },
  4: { text: 'text-orange-600 dark:text-orange-500', border: 'border-orange-500/60' },
  5: { text: 'text-purple-600 dark:text-purple-500', border: 'border-purple-500/60' },
};

export const keyOf = (item: SelectedItem) => `${item.id}-${item.lvl}`;

export function ItemSelect({
  catalog,
  value,
  onChange,
  disabled,
}: {
  catalog: CatalogItem[];
  value: SelectedItem[];
  onChange: (next: SelectedItem[]) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const options = useMemo<Option[]>(
    () =>
      catalog.map((e) => {
        const label = `${e.enhancement_level}: ${e.name}`;
        return {
          key: `${e.id}-${e.enhancement_level}`,
          id: e.id,
          lvl: e.enhancement_level,
          icon: e.icon,
          grade: e.grade,
          label,
          search: label.toLowerCase(),
        };
      }),
    [catalog],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.search.includes(q)) : options;
  }, [options, query]);

  const byKey = useMemo(() => new Map(options.map((o) => [o.key, o])), [options]);
  const selectedKeys = useMemo(() => new Set(value.map(keyOf)), [value]);

  const remove = (item: SelectedItem) => onChange(value.filter((v) => keyOf(v) !== keyOf(item)));
  const toggle = (opt: Option) =>
    selectedKeys.has(opt.key) ? remove(opt) : onChange([...value, { id: opt.id, lvl: opt.lvl }]);

  const count = value.length;

  return (
    <div className="space-y-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button variant="outline" role="combobox" disabled={disabled} className="w-full justify-between" />}
        >
          {count > 0 ? t('select.count', { count }) : t('select.placeholder')}
          <ChevronsUpDown className="opacity-50" />
        </PopoverTrigger>
        <PopoverContent className="w-(--anchor-width) gap-0 p-0" align="start">
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 size-4 shrink-0 opacity-50" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t('select.search')}
              placeholder={t('select.search')}
              className="flex h-10 w-full bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">{t('select.empty')}</div>
          ) : (
            // Монтируется заново при каждом открытии — виртуализатор всегда видит свой scroll-элемент.
            <VirtualItemList options={filtered} selectedKeys={selectedKeys} onToggle={toggle} />
          )}
        </PopoverContent>
      </Popover>

      {count > 0 && (
        <div className="max-h-[18.35rem] divide-y overflow-y-auto border">
          {value.map((v) => {
            const opt = byKey.get(keyOf(v));
            return (
              <div key={keyOf(v)} className="flex items-center gap-2 p-2 odd:bg-muted/40">
                <ItemIcon icon={opt?.icon} grade={opt?.grade ?? 0} />
                <span className={cn('truncate text-sm', GRADES[opt?.grade ?? 0]?.text)}>
                  {opt ? opt.label : `${v.lvl}: ${v.id}`}
                </span>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="ml-auto shrink-0"
                  aria-label={t('select.remove')}
                  disabled={disabled}
                  onClick={() => remove(v)}
                >
                  <X />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function VirtualItemList({
  options,
  selectedKeys,
  onToggle,
}: {
  options: Option[];
  selectedKeys: Set<string>;
  onToggle: (opt: Option) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: options.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });

  // Высота под содержимое, но не выше 288px — дальше скроллим.
  const listHeight = Math.min(options.length * ROW_HEIGHT, 288);

  return (
    <div ref={parentRef} className="overflow-y-auto" style={{ height: listHeight }}>
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((row) => {
          const opt = options[row.index];
          return (
            <button
              type="button"
              key={opt.key}
              aria-pressed={selectedKeys.has(opt.key)}
              onClick={() => onToggle(opt)}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: row.size,
                transform: `translateY(${row.start}px)`,
              }}
              className="group flex items-center gap-2 ps-1 pe-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
            >
              <ItemIcon icon={opt.icon} grade={opt.grade} />
              <span className={cn('truncate', GRADES[opt.grade]?.text)}>{opt.label}</span>
              <Check className="ml-auto size-4 shrink-0 opacity-0 group-aria-pressed:opacity-100" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ItemIcon({ icon, grade }: { icon?: string; grade: number }) {
  if (!icon) return <div className="size-8 shrink-0 border bg-muted" />;
  return (
    <img
      src={ICON_BASE + icon}
      alt=""
      loading="lazy"
      className={cn('size-8 shrink-0 border object-contain', GRADES[grade]?.border)}
    />
  );
}
