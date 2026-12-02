import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { HomePage } from '@/pages/home-page';
import { SettingsPage } from '@/pages/settings-page';

// Простейший роутинг по pathname (SPA, сервер отдаёт index.html на любой путь):
//   /user/:token — страница настроек
//   всё остальное — главная
export default function App() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const dark = theme === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';
  const themeLabel = dark ? t('theme.light') : t('theme.dark');
  const [section, token] = window.location.pathname.split('/').filter(Boolean);

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center gap-4 border-b bg-card px-3 py-2">
        <a href="/" className="flex min-w-0 items-center gap-2 font-medium">
          <img src="/favicon.svg" alt="" className="size-6" />
          <h1 className="truncate">{t('app.title')}</h1>
        </a>
        <div className="ml-auto">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={themeLabel}
                  onClick={() => setTheme(dark ? 'light' : 'dark')}
                />
              }
            >
              {dark ? <Sun /> : <Moon />}
            </TooltipTrigger>
            <TooltipContent>{themeLabel}</TooltipContent>
          </Tooltip>
        </div>
      </header>
      <main className="flex flex-1 flex-col p-4 text-sm">
        {section === 'user' && token ? <SettingsPage token={token} /> : <HomePage />}
      </main>
    </div>
  );
}
