/**
 * Dernière page ouverte (appli native) : quand le téléphone ferme l'app en arrière-plan, elle rouvre
 * la page où l'on était au lieu de repartir de l'accueil.
 * La page est notée à chaque changement ; au démarrage (pendant l'écran de chargement), on y retourne
 * en repassant par sa catégorie et sa section, pour que le bouton « Retour » mène au bon endroit.
 * Sur le web, l'adresse de la page joue déjà ce rôle : rien n'est fait.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useGlobalSearchParams, usePathname, useRootNavigationState, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { categoryById, categoryOfPath } from './sections';
import type { CategoryId } from './sections';

const KEY = 'lastPage';

/** Page d'accueil de chaque catégorie qui n'a qu'une section. */
const SECTION_ROOT: Partial<Record<CategoryId, string>> = {
  finance: '/amf',
  culture: '/politique',
  grammaire: '/francais',
};

/** Les pages à ouvrir l'une après l'autre pour arriver sur `url` (adresse avec ses paramètres). */
export function chainTo(url: string): string[] {
  const path = url.split('?')[0];
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'categorie') return categoryById(parts[1] ?? '') ? [path] : [];
  const cat = categoryOfPath(path);
  if (!cat) return [];
  const root = cat === 'langues' ? '/' + parts[0] : SECTION_ROOT[cat]!;
  return [...new Set([`/categorie/${cat}`, root, url])];
}

/** Note la page ouverte et la rouvre au démarrage. À placer une fois dans le layout racine. */
export function LastPage() {
  const native = Platform.OS !== 'web';
  const pathname = usePathname();
  const segments = useSegments();
  const params = useGlobalSearchParams();
  const ready = !!useRootNavigationState()?.key;
  // On ne note rien avant d'avoir relu la page enregistrée (sinon l'accueil l'écraserait).
  const restored = useRef(false);

  // Au démarrage : rouvrir la dernière page.
  useEffect(() => {
    if (!native || !ready || restored.current) return;
    let cancelled = false;
    AsyncStorage.getItem(KEY)
      .then((url) => {
        if (cancelled || !url) return;
        for (const step of chainTo(url)) router.push(step as never);
      })
      .catch(() => {})
      .finally(() => {
        restored.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [native, ready]);

  // À chaque changement de page : la noter, avec ses paramètres qui ne sont pas dans le chemin (?s=2, ?tab=…).
  const routeParams = new Set(segments.filter((s) => s.startsWith('[')).map((s) => s.replace(/^\[+\.*|\]+$/g, '')));
  const query = Object.entries(params)
    .filter(([k, v]) => !routeParams.has(k) && typeof v === 'string')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v as string)}`)
    .join('&');
  const url = pathname + (query ? `?${query}` : '');
  useEffect(() => {
    if (!native || !restored.current) return;
    AsyncStorage.setItem(KEY, url).catch(() => {});
  }, [native, url]);

  return null;
}
