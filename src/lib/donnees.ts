import { supabase } from "./supabase";
import type { AideEtape, Annonce, InvitationAnnonce, Membre, MetierMembre, ParticipantAnnonce, Personnage, QueteTerminee, SuccesDonjon } from "./types";
import { avecFiche, PREFIXE_ALIGNEMENT, suitLaFiche, type Fiche } from "./alignement";

type Page<T> = PromiseLike<{ data: T[] | null; error: { code?: string; message: string } | null; count?: number | null }>;
/**
 * Toutes les lignes d'une lecture. Supabase en renvoie 1 000 au plus par requête : au-delà, les dernières lignes
 * (souvent les plus récentes) manquaient sans erreur. La première page donne le total, les suivantes partent ensemble.
 * `page` doit trier sur une clé unique, pour que les pages ne se chevauchent pas.
 */
async function toutesLesLignes<T>(page: (debut: number, fin: number, compter: boolean) => Page<T>): Promise<T[]> {
  const TAILLE = 1000;
  const premiere = await page(0, TAILLE - 1, true);
  if (premiere.error) throw premiere.error;
  const lignes = [...(premiere.data ?? [])];
  const total = premiere.count ?? lignes.length;
  if (lignes.length < TAILLE || total <= TAILLE) return lignes;
  const suites = await Promise.all(
    Array.from({ length: Math.ceil(total / TAILLE) - 1 }, (_, i) => page((i + 1) * TAILLE, (i + 2) * TAILLE - 1, false)),
  );
  for (const s of suites) {
    if (s.error) throw s.error;
    lignes.push(...(s.data ?? []));
  }
  return lignes;
}
const absente = (e: unknown) => ["42P01", "PGRST205"].includes((e as { code?: string })?.code ?? "");

export type DonneesGuilde = {
  membres: Map<string, Membre>;
  personnages: Personnage[];
};

export async function chargerGuilde(): Promise<DonneesGuilde> {
  const [m, p] = await Promise.all([
    supabase.from("membres").select("*").eq("valide", true),
    supabase.from("personnages").select("*").order("nom"),
  ]);
  if (m.error) throw m.error;
  if (p.error) throw p.error;
  return {
    membres: new Map((m.data as Membre[]).map((x) => [x.id, x])),
    personnages: p.data as Personnage[],
  };
}

/** Camp, niveau d'alignement, ordre et rang des personnages (tous, ou un seul). */
export async function chargerFiches(personnageId?: string): Promise<Map<string, Fiche>> {
  let req = supabase.from("personnages").select("id, alignement, niveau_quete_alignement, ordre, rang_ordre");
  if (personnageId) req = req.eq("id", personnageId);
  const { data, error } = await req;
  if (error) throw error;
  return new Map(((data ?? []) as (Fiche & { id: string })[]).map((f) => [f.id, f]));
}

/** Enregistre le camp, le niveau d'alignement, l'ordre et le rang d'un personnage. */
export async function enregistrerFiche(personnageId: string, f: Fiche): Promise<void> {
  const { error } = await supabase.from("personnages").update({
    alignement: f.alignement, niveau_quete_alignement: f.niveau_quete_alignement, ordre: f.ordre, rang_ordre: f.rang_ordre,
  }).eq("id", personnageId);
  if (error) throw error;
}

/** Le préfixe peut-il contenir des quêtes d'alignement ou d'ordre ? */
const toucheAlignement = (prefixe?: string) => !prefixe || prefixe.startsWith(PREFIXE_ALIGNEMENT) || PREFIXE_ALIGNEMENT.startsWith(prefixe);

/**
 * Quêtes terminées. `prefixe` limite à une série (ex. "em-"). Les quêtes d'alignement et d'ordre suivent la fiche
 * du personnage (voir lib/alignement) : leurs cases enregistrées gardent seulement leur date, les autres sont
 * ajoutées sans date (termine_le vide).
 * Supabase renvoie 1 000 lignes au maximum par requête : on lit par pages pour ne rien perdre.
 */
export async function toutesLesQuetes(prefixe?: string, personnageId?: string): Promise<(QueteTerminee & { termine_le: string })[]> {
  const fiches = toucheAlignement(prefixe) ? chargerFiches(personnageId) : Promise.resolve(new Map<string, Fiche>());
  const lignes = await toutesLesLignes<QueteTerminee & { termine_le: string }>((debut, fin, compter) => {
    let req = supabase.from("quetes_terminees").select("personnage_id, quete_id, termine_le", compter ? { count: "exact" } : undefined).order("personnage_id").order("quete_id");
    if (prefixe) req = req.like("quete_id", `${prefixe}%`);
    if (personnageId) req = req.eq("personnage_id", personnageId);
    return req.range(debut, fin);
  });
  const parFiche = await fiches;
  if (!parFiche.size) return lignes;
  const selonFiche = new Map([...parFiche].map(([id, f]) => [id, avecFiche(new Set(), f)]));
  const gardees = lignes.filter((l) => !suitLaFiche(l.quete_id) || selonFiche.get(l.personnage_id)?.has(l.quete_id));
  const presentes = new Set(gardees.map((l) => l.personnage_id + "|" + l.quete_id));
  for (const [pid, ids] of selonFiche) for (const q of ids) {
    if ((!prefixe || q.startsWith(prefixe)) && !presentes.has(pid + "|" + q)) gardees.push({ personnage_id: pid, quete_id: q, termine_le: "" });
  }
  return gardees;
}

/** Date de fin de chaque quête d'un personnage (sert aux badges). */
export async function chargerDatesQuetes(personnageId: string): Promise<Map<string, string>> {
  const lignes = await toutesLesQuetes(undefined, personnageId);
  return new Map(lignes.map((l) => [l.quete_id, l.termine_le]));
}

export async function chargerQuetes(prefixe?: string, personnageId?: string): Promise<Map<string, Set<string>>> {
  const data = await toutesLesQuetes(prefixe, personnageId);
  const parPerso = new Map<string, Set<string>>();
  for (const r of data) {
    if (!parPerso.has(r.personnage_id)) parPerso.set(r.personnage_id, new Set());
    parPerso.get(r.personnage_id)!.add(r.quete_id);
  }
  return parPerso;
}

export async function chargerMetiers(membreId?: string): Promise<MetierMembre[]> {
  let req = supabase.from("metiers_membre").select("*");
  if (membreId) req = req.eq("membre_id", membreId);
  const { data, error } = await req;
  if (error) throw error;
  return data as MetierMembre[];
}

/** Préfixe des identifiants de quêtes d'un Dofus (toutes les quêtes d'un Dofus partagent le même). */
export function prefixeDofus(ids: string[]): string | undefined {
  return ids[0]?.split("-")[0] + "-";
}

/** Dofus que chaque personnage veut commencer : personnage -> ensemble d'identifiants de Dofus. */
export async function chargerSouhaits(personnageId?: string): Promise<Map<string, Set<string>>> {
  let req = supabase.from("dofus_souhaites").select("personnage_id, dofus_id");
  if (personnageId) req = req.eq("personnage_id", personnageId);
  const { data, error } = await req;
  if (error) throw error;
  const res = new Map<string, Set<string>>();
  for (const r of data as { personnage_id: string; dofus_id: string }[]) {
    if (!res.has(r.personnage_id)) res.set(r.personnage_id, new Set());
    res.get(r.personnage_id)!.add(r.dofus_id);
  }
  return res;
}

export type EtatAvis = "en_cours" | "livre";
export type LigneAvis = { personnage_id: string; avis_id: string; etat: EtatAvis; maj_le: string };

/** Avis de recherche de toute la guilde (ou d'un personnage), lus par pages de 1 000 lignes. */
export async function chargerAvis(personnageId?: string): Promise<LigneAvis[]> {
  return toutesLesLignes<LigneAvis>((debut, fin, compter) => {
    let req = supabase.from("avis_personnage").select("personnage_id, avis_id, etat, maj_le", compter ? { count: "exact" } : undefined).order("personnage_id").order("avis_id");
    if (personnageId) req = req.eq("personnage_id", personnageId);
    return req.range(debut, fin);
  });
}

export type CompteMetamob = { possedes: number; total: number };
export type QueteMetamob = {
  personnage: string; etape: number; etapes: number; archis: CompteMetamob; boss: CompteMetamob;
  /** Quêtes menées en parallèle (exemplaires nécessaires de chaque monstre). */
  parallele?: number;
  /** Archis possédés : identifiant Metamob -> quantité (seulement ceux qu'on a). */
  possession?: Record<string, number>;
};
export type ResumeMetamob = { pseudo: string | null; quetes: QueteMetamob[]; maj_le?: string; ancien?: boolean; introuvable?: boolean };

/** Quêtes du Dofus Ocre d'un membre sur Metamob (passe par la fonction serveur, qui garde la clé API). */
export async function chargerMetamob(membreId: string, forcer = false): Promise<ResumeMetamob> {
  const { data, error } = await supabase.functions.invoke("metamob", { body: { membre_id: membreId, forcer } });
  if (error) {
    // Le message utile est dans le corps de la réponse d'erreur.
    const corps = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(corps?.erreur ?? "Metamob est injoignable pour le moment.");
  }
  // Réponse sans la liste des quêtes (fonction modifiée, erreur renvoyée en 200…) : une erreur lisible plutôt qu'une page
  // de profil blanche (la jauge lisait resume.quetes sans vérifier).
  if (!data || !Array.isArray((data as Partial<ResumeMetamob>).quetes)) throw new Error("Metamob a renvoyé une réponse inattendue.");
  return data as ResumeMetamob;
}

/** Message lisible d'une erreur de fonction Supabase : le message du serveur, sinon le code HTTP et le texte reçu. */
async function messageErreurFonction(error: unknown): Promise<string> {
  const reponse = (error as { context?: Response }).context;
  if (reponse && typeof reponse.text === "function") {
    const texte = await reponse.clone().text().catch(() => "");
    try { const corps = JSON.parse(texte); if (corps?.erreur) return corps.erreur; } catch { /* pas du JSON */ }
    if (reponse.status === 404) return "La fonction metamob n'est pas déployée sur Supabase.";
    if (reponse.status === 546 || /WORKER_LIMIT/i.test(texte)) return "La fonction metamob a dépassé ses limites de calcul (code 546).";
    return `La fonction metamob a répondu ${reponse.status}${texte ? ` : ${texte.slice(0, 160)}` : ""}.`;
  }
  return error instanceof Error && error.message ? `Metamob est injoignable (${error.message}).` : "Metamob est injoignable pour le moment.";
}

export type ArchiMetamob = { id: number; nom: string; etape: number };
export type LigneMetamobGuilde = { membre_id: string; pseudo: string | null; donnees: ResumeMetamob | null; maj_le: string | null };
export type MetamobGuilde = { membres: LigneMetamobGuilde[]; catalogue: ArchiMetamob[]; restants: number; alerte?: string | null };

/** La quête Ocre de toute la guilde ; la fonction rafraîchit à chaque appel un petit lot de résumés trop vieux. */
export async function chargerMetamobGuilde(): Promise<MetamobGuilde> {
  const { data, error } = await supabase.functions.invoke("metamob", { body: { guilde: true } });
  if (error) throw new Error(await messageErreurFonction(error));
  return data as MetamobGuilde;
}

/** Nombre d'avis livrés par un personnage. */
export async function compterAvisLivres(personnageId: string): Promise<number> {
  const { count, error } = await supabase
    .from("avis_personnage")
    .select("avis_id", { count: "exact", head: true })
    .eq("personnage_id", personnageId)
    .eq("etat", "livre");
  if (error) throw error;
  return count ?? 0;
}

/** Inscriptions « Je peux aider ». `prefixe` limite à une série (ex. « etp- »), `personnageId` à un personnage. */
export async function chargerAides(prefixe?: string, personnageId?: string): Promise<AideEtape[]> {
  try {
    return await toutesLesLignes<AideEtape>((debut, fin, compter) => {
      let req = supabase.from("aides_etapes").select("personnage_id, quete_id, note, cree_le", compter ? { count: "exact" } : undefined)
        .order("cree_le").order("personnage_id").order("quete_id");
      if (prefixe) req = req.like("quete_id", `${prefixe}%`);
      if (personnageId) req = req.eq("personnage_id", personnageId);
      return req.range(debut, fin);
    });
  } catch (e) {
    // Table absente (migration 006 pas encore passée) : on affiche le site sans l'entraide plutôt qu'une erreur.
    if (absente(e)) return [];
    throw e;
  }
}

export async function proposerAide(personnageId: string, queteId: string, note: string): Promise<void> {
  const texte = note.trim().slice(0, 140);
  const { error } = await supabase
    .from("aides_etapes")
    .upsert({ personnage_id: personnageId, quete_id: queteId, note: texte || null }, { onConflict: "personnage_id,quete_id" });
  if (error) throw error;
}

export async function retirerAide(personnageId: string, queteId: string): Promise<void> {
  const { error } = await supabase.from("aides_etapes").delete().eq("personnage_id", personnageId).eq("quete_id", queteId);
  if (error) throw error;
}

/** Dofus Ocre saisi à la main pour un personnage (quand Metamob ne répond pas ou n'est pas utilisé). */
export type SaisieOcre = { archis: number; archisTotal: number; boss: number; bossTotal: number };

export async function enregistrerOcre(personnageId: string, v: SaisieOcre): Promise<void> {
  const { error } = await supabase
    .from("personnages")
    .update({ ocre_archis: v.archis, ocre_archis_total: v.archisTotal, ocre_boss: v.boss, ocre_boss_total: v.bossTotal, ocre_saisi_le: new Date().toISOString() })
    .eq("id", personnageId);
  if (error) throw error;
}

export async function effacerOcre(personnageId: string): Promise<void> {
  const { error } = await supabase
    .from("personnages")
    .update({ ocre_archis: null, ocre_archis_total: null, ocre_boss: null, ocre_boss_total: null, ocre_saisi_le: null })
    .eq("id", personnageId);
  if (error) throw error;
}

/** Succès de donjon visés ou faits par toute la guilde (petite table, chargée d'un coup). */
export async function chargerSucces(): Promise<SuccesDonjon[]> {
  // Plus de 1 000 lignes dans la guilde : sans pages, les succès cochés en dernier n'étaient plus relus.
  try {
    return await toutesLesLignes<SuccesDonjon>((debut, fin, compter) =>
      supabase.from("succes_donjon").select("personnage_id, succes_id, statut, maj_le", compter ? { count: "exact" } : undefined)
        .order("personnage_id").order("succes_id").range(debut, fin));
  } catch (e) {
    // Table absente (migration 009 pas encore passée) : le site s'affiche sans les succès plutôt qu'en erreur.
    if (absente(e)) return [];
    throw e;
  }
}

/** Statut d'un succès pour un personnage ; `null` retire la ligne. */
export async function definirSucces(personnageId: string, succesId: string, statut: "vise" | "fait" | null): Promise<void> {
  if (statut === null) {
    const { error } = await supabase.from("succes_donjon").delete().eq("personnage_id", personnageId).eq("succes_id", succesId);
    if (error) throw error;
    return;
  }
  const { error } = await supabase
    .from("succes_donjon")
    .upsert({ personnage_id: personnageId, succes_id: succesId, statut, maj_le: new Date().toISOString() }, { onConflict: "personnage_id,succes_id" });
  if (error) throw error;
}

/** Marque ou retire plusieurs succès d'un coup (« tout cocher » sur un donjon ou une colonne). */
export async function definirSuccesPlusieurs(personnageId: string, succesIds: string[], fait: boolean): Promise<void> {
  if (succesIds.length === 0) return;
  if (!fait) {
    const { error } = await supabase.from("succes_donjon").delete().eq("personnage_id", personnageId).in("succes_id", succesIds);
    if (error) throw error;
    return;
  }
  const maj_le = new Date().toISOString();
  const { error } = await supabase
    .from("succes_donjon")
    .upsert(succesIds.map((succes_id) => ({ personnage_id: personnageId, succes_id, statut: "fait", maj_le })), { onConflict: "personnage_id,succes_id" });
  if (error) throw error;
}

/** « Aide en masse » : inscrit le personnage sur plusieurs étapes d'un coup (note facultative par étape). */
export async function proposerAidesPlusieurs(personnageId: string, etapes: { queteId: string; note: string }[]): Promise<void> {
  if (etapes.length === 0) return;
  const { error } = await supabase.from("aides_etapes").upsert(
    etapes.map((e) => ({ personnage_id: personnageId, quete_id: e.queteId, note: e.note.trim().slice(0, 140) || null })),
    { onConflict: "personnage_id,quete_id" },
  );
  if (error) throw error;
}

/** Retire le personnage de plusieurs étapes d'un coup. */
export async function retirerAidesPlusieurs(personnageId: string, queteIds: string[]): Promise<void> {
  if (queteIds.length === 0) return;
  const { error } = await supabase.from("aides_etapes").delete().eq("personnage_id", personnageId).in("quete_id", queteIds);
  if (error) throw error;
}

// ---------- Annonces de sorties ----------

export type DonneesAnnonces = { annonces: Annonce[]; participants: ParticipantAnnonce[]; invitations: InvitationAnnonce[] };

/** Annonces, inscrits et invitations. Tables absentes (migrations 012 ou 013 pas passées) : listes vides. */
export async function chargerAnnonces(): Promise<DonneesAnnonces> {
  const [a, p, i] = await Promise.all([
    supabase.from("annonces").select("*"),
    supabase.from("annonces_participants").select("annonce_id, personnage_id, cree_le"),
    supabase.from("annonces_invitations").select("*"),
  ]);
  const absente = (e: { code?: string } | null) => !!e && (e.code === "42P01" || e.code === "PGRST205");
  if (absente(a.error) || absente(p.error)) return { annonces: [], participants: [], invitations: [] };
  if (a.error) throw a.error;
  if (p.error) throw p.error;
  if (i.error && !absente(i.error)) throw i.error;
  return { annonces: a.data as Annonce[], participants: p.data as ParticipantAnnonce[], invitations: (i.data ?? []) as InvitationAnnonce[] };
}

/**
 * Invite des membres à une sortie, puis les mentionne sur Discord (un échec Discord n'annule pas les invitations).
 * `mentionner = false` à la création : c'est le message d'annonce lui-même qui les mentionnera.
 */
export async function inviter(annonceId: string, membreIds: string[], parId: string, mentionner = true): Promise<void> {
  if (membreIds.length === 0) return;
  const { error } = await supabase
    .from("annonces_invitations")
    .upsert(membreIds.map((membre_id) => ({ annonce_id: annonceId, membre_id, invite_par: parId })), { onConflict: "annonce_id,membre_id", ignoreDuplicates: true });
  if (error) throw error;
  if (mentionner) await supabase.functions.invoke("annoncer-sortie", { body: { annonce_id: annonceId, invitations: true } }).catch(() => {});
}

export async function repondreInvitation(annonceId: string, membreId: string, statut: "acceptee" | "refusee"): Promise<void> {
  const { error } = await supabase.from("annonces_invitations")
    .update({ statut, repondu_le: new Date().toISOString() }).eq("annonce_id", annonceId).eq("membre_id", membreId);
  if (error) throw error;
}

export async function annulerInvitation(annonceId: string, membreId: string): Promise<void> {
  const { error } = await supabase.from("annonces_invitations").delete().eq("annonce_id", annonceId).eq("membre_id", membreId);
  if (error) throw error;
}

export type ChampsAnnonce = Omit<Annonce, "id" | "auteur_id" | "annonce_discord_le" | "cree_le" | "maj_le">;

/** Crée (sans id) ou modifie une annonce ; renvoie son identifiant. */
export async function enregistrerAnnonce(champs: ChampsAnnonce, auteurId: string, id?: string): Promise<string> {
  if (id) {
    const { error } = await supabase.from("annonces").update(champs).eq("id", id);
    if (error) throw error;
    return id;
  }
  const { data, error } = await supabase.from("annonces").insert({ ...champs, auteur_id: auteurId }).select("id").single();
  if (error) throw error;
  return (data as { id: string }).id;
}

export async function supprimerAnnonce(id: string): Promise<void> {
  const { error } = await supabase.from("annonces").delete().eq("id", id);
  if (error) throw error;
}

export async function participer(annonceId: string, personnageId: string): Promise<void> {
  const { error } = await supabase.from("annonces_participants").insert({ annonce_id: annonceId, personnage_id: personnageId });
  if (error) throw error;
}

export async function retirerParticipation(annonceId: string, personnageId: string): Promise<void> {
  const { error } = await supabase.from("annonces_participants").delete().eq("annonce_id", annonceId).eq("personnage_id", personnageId);
  if (error) throw error;
}

/** Demande l'annonce de la sortie sur Discord (fonction « annoncer-sortie ») ; un échec n'empêche pas la création. */
export async function annoncerSurDiscord(annonceId: string, details: string[]): Promise<void> {
  await supabase.functions.invoke("annoncer-sortie", { body: { annonce_id: annonceId, details } }).catch(() => {});
}

// ---------- Disponibilités (semaine type) ----------

/** Disponibilités de toute la guilde, et la date de mise à jour de chaque membre. Table absente : rien. */
export async function chargerDispos(): Promise<{ dispos: Map<string, Set<number>>; majLe: Map<string, string> }> {
  const { data, error } = await supabase.from("disponibilites").select("membre_id, creneaux, maj_le");
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return { dispos: new Map(), majLe: new Map() };
    throw error;
  }
  const lignes = (data ?? []) as { membre_id: string; creneaux: number[]; maj_le: string }[];
  return {
    dispos: new Map(lignes.map((l) => [l.membre_id, new Set(l.creneaux)])),
    majLe: new Map(lignes.map((l) => [l.membre_id, l.maj_le])),
  };
}

export async function enregistrerDispos(membreId: string, creneaux: number[]): Promise<void> {
  const { error } = await supabase.from("disponibilites").upsert({ membre_id: membreId, creneaux: [...creneaux].sort((a, b) => a - b) });
  if (error) throw error;
}

// ---------- Absences datées et liens utiles ----------

const tableAbsente = (e: { code?: string } | null) => !!e && (e.code === "42P01" || e.code === "PGRST205");

export async function chargerAbsences(): Promise<import("./disponibilites").Absence[]> {
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase.from("absences").select("id, membre_id, debut, fin, motif").gte("fin", aujourdhui).order("debut");
  if (tableAbsente(error)) return [];
  if (error) throw error;
  return (data ?? []) as import("./disponibilites").Absence[];
}

export async function ajouterAbsence(membreId: string, debut: string, fin: string, motif: string | null): Promise<void> {
  const { error } = await supabase.from("absences").insert({ membre_id: membreId, debut, fin, motif });
  if (error) throw error;
}

export async function supprimerAbsence(id: string): Promise<void> {
  const { error } = await supabase.from("absences").delete().eq("id", id);
  if (error) throw error;
}

export type LienUtile = { id: string; titre: string; url: string; description: string | null; ordre: number };

export async function chargerLiens(): Promise<LienUtile[]> {
  const { data, error } = await supabase.from("liens_utiles").select("id, titre, url, description, ordre").order("ordre").order("cree_le");
  if (tableAbsente(error)) return [];
  if (error) throw error;
  return (data ?? []) as LienUtile[];
}

export async function enregistrerLien(lien: Omit<LienUtile, "id"> & { id?: string }, auteurId: string): Promise<void> {
  const { id, ...champs } = lien;
  const { error } = id
    ? await supabase.from("liens_utiles").update(champs).eq("id", id)
    : await supabase.from("liens_utiles").insert({ ...champs, cree_par: auteurId });
  if (error) throw error;
}

export async function supprimerLien(id: string): Promise<void> {
  const { error } = await supabase.from("liens_utiles").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Quêtes liées aux donjons ----------

/** Parmi ces quêtes, celles qu'un personnage a terminées. */
export async function chargerQuetesFaites(personnageId: string, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const [res, fiche] = await Promise.all([
    supabase.from("quetes_terminees").select("quete_id").eq("personnage_id", personnageId).in("quete_id", ids),
    ids.some(suitLaFiche) ? chargerFiches(personnageId).then((m) => m.get(personnageId)) : Promise.resolve(undefined),
  ]);
  if (res.error) throw res.error;
  const faites = new Set((res.data ?? []).map((x: { quete_id: string }) => x.quete_id));
  if (!ids.some(suitLaFiche)) return faites;
  const voulues = new Set(ids);
  return new Set([...avecFiche(faites, fiche)].filter((q) => voulues.has(q)));
}

/** Coche ou décoche une seule quête (sans toucher aux autres étapes). */
export async function marquerQuete(personnageId: string, queteId: string, faite: boolean): Promise<void> {
  const { error } = faite
    ? await supabase.from("quetes_terminees").upsert({ personnage_id: personnageId, quete_id: queteId })
    : await supabase.from("quetes_terminees").delete().eq("personnage_id", personnageId).eq("quete_id", queteId);
  if (error) throw error;
}

// ---------- La Brocante des boulets ----------

export type StatVente = { libelle: string; valeur: number };
export type Vente = {
  id: string; membre_id: string; objet_id: number; objet_nom: string; objet_niveau: number; objet_type: string | null; objet_icone: number | null;
  stats: StatVente[]; prix: number; prix_hdv: number | null; note: string | null;
  statut: "en_vente" | "reserve" | "vendu"; reserve_pour: string | null; vendu_le: string | null; cree_le: string;
};
export type InteretVente = { vente_id: string; membre_id: string; cree_le: string };

/** Objets en vente ou réservés, et ceux vendus depuis moins de 7 jours ; avec les intérêts. */
export async function chargerBrocante(): Promise<{ ventes: Vente[]; interets: InteretVente[] }> {
  const depuis = new Date(Date.now() - 7 * 864e5).toISOString();
  const [v, i] = await Promise.all([
    supabase.from("brocante").select("*").or(`statut.neq.vendu,vendu_le.gte.${depuis}`).order("cree_le", { ascending: false }),
    supabase.from("brocante_interets").select("vente_id, membre_id, cree_le"),
  ]);
  if (v.error) { if (tableAbsente(v.error)) return { ventes: [], interets: [] }; throw v.error; }
  return { ventes: (v.data ?? []) as Vente[], interets: (i.data ?? []) as InteretVente[] };
}

/** Met un objet en vente, puis l'annonce sur Discord. Renvoie si l'annonce est partie (la vente, elle, est faite). */
export async function publierVente(vente: Omit<Vente, "id" | "statut" | "reserve_pour" | "vendu_le" | "cree_le">): Promise<{ annonce: boolean; raison?: string }> {
  const { data, error } = await supabase.from("brocante").insert(vente).select("id").single();
  if (error) throw error;
  const { data: r, error: e2 } = await supabase.functions.invoke("brocante-interet", { body: { vente_id: data.id, action: "vente" } });
  if (e2) return { annonce: false, raison: "L'annonce sur Discord n'a pas pu partir (fonction brocante-interet déployée ?)." };
  return { annonce: !!r?.poste, raison: r?.raison };
}

export async function majVente(id: string, champs: Partial<Pick<Vente, "statut" | "reserve_pour" | "vendu_le" | "prix" | "prix_hdv" | "note" | "stats">>): Promise<void> {
  const { error } = await supabase.from("brocante").update(champs).eq("id", id);
  if (error) throw error;
}

export async function supprimerVente(id: string): Promise<void> {
  const { error } = await supabase.from("brocante").delete().eq("id", id);
  if (error) throw error;
}

/** « Intéressé » : enregistre l'intérêt puis prévient le vendeur sur Discord (une fois). */
export async function seDireInteresse(venteId: string, membreId: string): Promise<{ prevenu: boolean; raison?: string }> {
  const { error } = await supabase.from("brocante_interets").insert({ vente_id: venteId, membre_id: membreId });
  if (error && error.code !== "23505") throw error;
  const { data, error: e2 } = await supabase.functions.invoke("brocante-interet", { body: { vente_id: venteId } });
  if (e2) return { prevenu: false, raison: "Le vendeur n'a pas pu être prévenu sur Discord." };
  return { prevenu: !!data?.poste, raison: data?.raison };
}

export async function retirerInteret(venteId: string, membreId: string): Promise<void> {
  const { error } = await supabase.from("brocante_interets").delete().eq("vente_id", venteId).eq("membre_id", membreId);
  if (error) throw error;
}

// ---------- Quêtes en cours (parcours optimisé) ----------

export async function chargerQuetesEnCours(personnageId: string, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const { data, error } = await supabase.from("quetes_en_cours").select("quete_id").eq("personnage_id", personnageId).in("quete_id", ids);
  if (error) { if (tableAbsente(error)) return new Set(); throw error; }
  return new Set((data ?? []).map((x: { quete_id: string }) => x.quete_id));
}

/** Qui s'est positionné sur quelles quêtes, dans toute la guilde : quête -> personnages. */
export async function chargerEnCoursGuilde(ids: string[]): Promise<Map<string, string[]>> {
  const res = new Map<string, string[]>();
  if (!ids.length) return res;
  const { data, error } = await supabase.from("quetes_en_cours").select("quete_id, personnage_id").in("quete_id", ids);
  if (error) { if (tableAbsente(error)) return res; throw error; }
  for (const r of (data ?? []) as { quete_id: string; personnage_id: string }[]) res.set(r.quete_id, [...(res.get(r.quete_id) ?? []), r.personnage_id]);
  return res;
}

/** Parmi ces personnages et ces quêtes, lesquelles sont déjà faites : ensemble de « personnage|quête ». */
export async function chargerTerminesParmi(queteIds: string[], personnageIds: string[]): Promise<Set<string>> {
  if (!queteIds.length || !personnageIds.length) return new Set();
  const { data, error } = await supabase.from("quetes_terminees").select("personnage_id, quete_id").in("quete_id", queteIds).in("personnage_id", personnageIds);
  if (error) throw error;
  const lignes = (data ?? []) as { personnage_id: string; quete_id: string }[];
  const deduites = queteIds.filter(suitLaFiche);
  if (!deduites.length) return new Set(lignes.map((r) => `${r.personnage_id}|${r.quete_id}`));
  // Quêtes d'alignement et d'ordre : la fiche de chaque personnage fait foi (voir lib/alignement).
  const fiches = await chargerFiches();
  const sortie = new Set(lignes.filter((r) => !suitLaFiche(r.quete_id)).map((r) => `${r.personnage_id}|${r.quete_id}`));
  for (const pid of personnageIds) {
    const faites = avecFiche(new Set(), fiches.get(pid));
    for (const q of deduites) if (faites.has(q)) sortie.add(`${pid}|${q}`);
  }
  return sortie;
}

export async function marquerEnCours(personnageId: string, queteId: string, enCours: boolean): Promise<void> {
  const { error } = enCours
    ? await supabase.from("quetes_en_cours").upsert({ personnage_id: personnageId, quete_id: queteId })
    : await supabase.from("quetes_en_cours").delete().eq("personnage_id", personnageId).eq("quete_id", queteId);
  if (error) throw error;
}

// ---------- Songes déclarés (classement et taux observés) ----------

export type SongeDeclare = {
  id: string; membre_id: string; intensite: string; vagues: number; bribes: number;
  butin: Record<string, number>; taux: Record<string, number>; cree_le: string;
  /** Profondeur atteinte (1 à 26) ; termine = arrivé au combat final (sinon perdu avant). */
  profondeur: number; termine: boolean;
};

export async function chargerSonges(): Promise<SongeDeclare[]> {
  const { data, error } = await supabase.from("songes_runs").select("*").order("cree_le", { ascending: false });
  if (error) { if (tableAbsente(error)) return []; throw error; }
  return (data ?? []) as SongeDeclare[];
}

export async function declarerSonge(songe: Omit<SongeDeclare, "id" | "cree_le">): Promise<void> {
  const { error } = await supabase.from("songes_runs").insert(songe);
  if (error) throw error;
}

export async function supprimerSonge(id: string): Promise<void> {
  const { error } = await supabase.from("songes_runs").delete().eq("id", id);
  if (error) throw error;
}
