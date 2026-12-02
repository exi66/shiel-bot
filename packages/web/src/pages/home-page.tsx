import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const INVITE_URL = `https://discord.com/oauth2/authorize?client_id=${__DISCORD_CLIENT_ID__}&permissions=2147551232&integration_type=0&scope=bot`;

/** Плейсхолдер главной страницы — позже здесь появится информация о боте. */
export function HomePage() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <div className="max-w-lg space-y-4 text-center">
        <h2 className="mx-auto w-fit text-brand-gradient text-3xl font-bold">{t('app.title')}</h2>
        <p className="text-muted-foreground">{t('home.description')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <a href={INVITE_URL} target="_blank" rel="noreferrer" className={cn(buttonVariants(), 'w-full')}>
            {t('home.invite')}
          </a>
          <a
            href={__GIT_URL__}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
          >
            {t('home.git')}
          </a>
        </div>
      </div>
    </div>
  );
}
