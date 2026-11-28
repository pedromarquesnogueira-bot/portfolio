export type HomeSlot = { projectId: string; imageUrl: string };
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
  const defaultHome = defaults.flatMap(([title, position]) => {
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
    return [{ id: project.id, title: project.title, url }];
  });

  const home = slides.map(slide => findById(slide.id)!);
  const preferred = findByTitle("Prêmio Reclame Aqui");
  const extraPool = saved ? saved.works.flatMap(id => {
    const project = findById(id);
    return project ? [project] : [];
  }) : [...(preferred ? [preferred] : []), ...projects];
  const extras = Array.from(new Map(extraPool.filter(project => !used.has(project.id)).map(project => [project.id, project])).values()).slice(0, 6);
  const works = [...home, ...extras];

  if (!saved) {
    const referenceOrder = ["Desafio em movimento", "Prêmio Reclame Aqui", "Vem extraordinar", "Anúncio Globalsat"];
    const first = referenceOrder.flatMap(title => {
      const project = findByTitle(title);
      return project && works.includes(project) ? [project] : [];
    });
    works.splice(0, works.length, ...first, ...works.filter(project => !first.includes(project)));
  }
  return { slides, works, selection: {
    home: slides.map(slide => ({ projectId: slide.id, imageUrl: slide.url })),
    works: extras.map(project => project.id),
  } };
}
