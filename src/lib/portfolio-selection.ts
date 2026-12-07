export type HomeSlot = { projectId: string; imageUrl: string; mobileImageUrl?: string };
export type PortfolioSelection = { home: HomeSlot[]; works: string[] };
type Project = {
  id: string;
  title: string;
  originalTitle?: string;
  image?: string;
  media: { type: string; url: string }[];
};

const defaults = [
  ["Desafio em movimento", 0],
  ["Vem extraordinar", 0],
  ["Anúncio Globalsat", 1],
  ["Vibe de vendas", 0],
  ["KVs Avulsos", 0],
  ["Caçadores de oportunidades", 0],
] as const;

const normalize = (title: string) => title.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export const isImage = (url: string) => Boolean(url) && !/\/video\/upload\/|\.(mp4|webm|mov|ogv)(?:[?#]|$)/i.test(url);

export function selectPortfolio<T extends Project>(projects: T[], saved?: PortfolioSelection | null) {
  const findByTitle = (title: string) => projects.find(p => normalize(p.originalTitle ?? p.title).includes(normalize(title)));
  const findById = (id: string) => projects.find(p => p.id === id);
  const defaultHome: HomeSlot[] = defaults.flatMap(([title, position]) => {
    const project = findByTitle(title);
    if (!project) return [];
    const imageUrl = project.media.filter(item => item.type === "media" && isImage(item.url)).at(position)?.url ?? "";
    return [{ projectId: project.id, imageUrl }];
  });
  for (const project of projects) {
    if (defaultHome.length >= 6) break;
    if (defaultHome.some(slot => slot.projectId === project.id)) continue;
    if (project.media.some(item => item.type === "media" && isImage(item.url)) || isImage(project.image ?? "")) {
      defaultHome.push({ projectId: project.id, imageUrl: "" });
    }
  }

  const used = new Set<string>();
  const slides = (saved?.home ?? defaultHome).slice(0, 6).flatMap(slot => {
    const project = findById(slot.projectId);
    if (!project || used.has(project.id)) return [];
    const images = project.media.filter(item => item.type === "media" && isImage(item.url));
    const chosenCover = slot.imageUrl === project.image && isImage(slot.imageUrl) ? slot.imageUrl : undefined;
    const url = chosenCover ?? images.find(item => item.url === slot.imageUrl)?.url
      ?? images[0]?.url ?? (isImage(project.image ?? "") ? project.image : undefined);
    if (!url) return [];
    used.add(project.id);
    const mobileImageUrl = slot.mobileImageUrl;
    const mobileUrl = typeof mobileImageUrl === "string" && /^https:\/\//i.test(mobileImageUrl) && isImage(mobileImageUrl)
      ? mobileImageUrl : undefined;
    return [{ id: project.id, title: project.title, url, mobileUrl }];
  });

  const home = slides.map(slide => findById(slide.id)!);
  const preferred = findByTitle("Prêmio Reclame Aqui");
  const extraPool = saved ? saved.works.flatMap(id => {
    const project = findById(id);
    return project ? [project] : [];
  }) : [...(preferred ? [preferred] : []), ...projects];
  const extras = Array.from(new Map(extraPool.filter(project => !used.has(project.id)).map(project => [project.id, project])).values()).slice(0, 6);
  const works: T[] = [];
  for (let index = 0; index < Math.max(home.length, extras.length); index += 2) {
    works.push(...extras.slice(index, index + 2), ...home.slice(index, index + 2));
  }

  return { slides, works, selection: {
    home: slides.map(slide => ({
      projectId: slide.id, imageUrl: slide.url,
      ...(slide.mobileUrl ? { mobileImageUrl: slide.mobileUrl } : {}),
    })),
    works: extras.map(project => project.id),
  } };
}
