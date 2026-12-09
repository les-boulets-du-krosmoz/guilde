-- =====================================================================
-- Vérification avant / après déploiement — LECTURE SEULE, ne modifie rien.
-- À lancer dans Supabase > SQL Editor juste avant les migrations, puis juste après :
-- les nombres de lignes doivent être identiques (ou plus grands si des membres ont joué entre-temps).
-- =====================================================================

-- 1. Nombre de lignes des tables qui existent déjà en production.
select 'membres' as table_, count(*) as lignes from public.membres
union all select 'personnages', count(*) from public.personnages
union all select 'metiers_membre', count(*) from public.metiers_membre
union all select 'quetes_terminees', count(*) from public.quetes_terminees
union all select 'ressources_cochees', count(*) from public.ressources_cochees
union all select 'dofus_souhaites', count(*) from public.dofus_souhaites
order by 1;

-- 2. Ce que les migrations 003 à 028 doivent avoir fait (après coup : tout doit être à « oui »).
-- 028 ne crée rien : elle reporte sur la fiche les quêtes d'alignement et d'ordre cochées. La dernière ligne compte
-- les persos dont la fiche est encore en retard sur leurs cases (niveau ou rang) : 0 attendu, juste après la 028.
with chaine_alignement(camp, numero, quete_id) as (values
    ('Bonta', 1, 'alb-55'), ('Bonta', 2, 'alb-56'), ('Bonta', 3, 'alb-57'), ('Bonta', 4, 'alb-58'), ('Bonta', 5, 'alb-59'), ('Bonta', 6, 'alb-60'),
    ('Bonta', 7, 'alb-61'), ('Bonta', 8, 'alb-62'), ('Bonta', 9, 'alb-63'), ('Bonta', 10, 'alb-64'), ('Bonta', 11, 'alb-65'), ('Bonta', 12, 'alb-66'),
    ('Bonta', 13, 'alb-67'), ('Bonta', 14, 'alb-68'), ('Bonta', 15, 'alb-69'), ('Bonta', 16, 'alb-70'), ('Bonta', 17, 'alb-71'), ('Bonta', 18, 'alb-72'),
    ('Bonta', 19, 'alb-73'), ('Bonta', 20, 'alb-74'), ('Bonta', 21, 'alb-75'), ('Bonta', 22, 'alb-76'), ('Bonta', 23, 'alb-77'), ('Bonta', 24, 'alb-78'),
    ('Bonta', 25, 'alb-79'), ('Bonta', 26, 'alb-80'), ('Bonta', 27, 'alb-81'), ('Bonta', 28, 'alb-82'), ('Bonta', 29, 'alb-83'), ('Bonta', 30, 'alb-84'),
    ('Bonta', 31, 'alb-85'), ('Bonta', 32, 'alb-86'), ('Bonta', 33, 'alb-87'), ('Bonta', 34, 'alb-88'), ('Bonta', 35, 'alb-89'), ('Bonta', 36, 'alb-90'),
    ('Bonta', 37, 'alb-91'), ('Bonta', 38, 'alb-92'), ('Bonta', 39, 'alb-93'), ('Bonta', 40, 'alb-94'), ('Bonta', 41, 'alb-257'), ('Bonta', 42, 'alb-258'),
    ('Bonta', 43, 'alb-259'), ('Bonta', 44, 'alb-260'), ('Bonta', 45, 'alb-261'), ('Bonta', 46, 'alb-262'), ('Bonta', 47, 'alb-263'), ('Bonta', 48, 'alb-264'),
    ('Bonta', 49, 'alb-265'), ('Bonta', 50, 'alb-266'), ('Bonta', 51, 'alb-280'), ('Bonta', 52, 'alb-281'), ('Bonta', 53, 'alb-282'), ('Bonta', 54, 'alb-283'),
    ('Bonta', 55, 'alb-284'), ('Bonta', 56, 'alb-285'), ('Bonta', 57, 'alb-286'), ('Bonta', 58, 'alb-290'), ('Bonta', 59, 'alb-289'), ('Bonta', 60, 'alb-291'),
    ('Bonta', 61, 'alb-293'), ('Bonta', 62, 'alb-294'), ('Bonta', 63, 'alb-295'), ('Bonta', 64, 'alb-296'), ('Bonta', 65, 'alb-302'), ('Bonta', 66, 'alb-298'),
    ('Bonta', 67, 'alb-299'), ('Bonta', 68, 'alb-303'), ('Bonta', 69, 'alb-304'), ('Bonta', 70, 'alb-333'), ('Bonta', 71, 'alb-318'), ('Bonta', 72, 'alb-321'),
    ('Bonta', 73, 'alb-325'), ('Bonta', 74, 'alb-326'), ('Bonta', 75, 'alb-334'), ('Bonta', 76, 'alb-335'), ('Bonta', 77, 'alb-328'), ('Bonta', 78, 'alb-451'),
    ('Bonta', 79, 'alb-456'), ('Bonta', 80, 'alb-457'), ('Bonta', 81, 'alb-337'), ('Bonta', 82, 'alb-343'), ('Bonta', 83, 'alb-1715'), ('Bonta', 84, 'alb-1717'),
    ('Bonta', 85, 'alb-1719'), ('Bonta', 86, 'alb-1721'), ('Bonta', 87, 'alb-1723'), ('Bonta', 88, 'alb-1728'), ('Bonta', 89, 'alb-1729'), ('Bonta', 90, 'alb-1730'),
    ('Bonta', 91, 'alb-1885'), ('Bonta', 92, 'alb-1887'), ('Bonta', 93, 'alb-1889'), ('Bonta', 94, 'alb-1891'), ('Bonta', 95, 'alb-1893'), ('Bonta', 96, 'alb-1895'),
    ('Bonta', 97, 'alb-1897'), ('Bonta', 98, 'alb-1899'), ('Bonta', 99, 'alb-1901'), ('Bonta', 100, 'alb-1903'), ('Brâkmar', 1, 'alk-375'), ('Brâkmar', 2, 'alk-376'),
    ('Brâkmar', 3, 'alk-377'), ('Brâkmar', 4, 'alk-378'), ('Brâkmar', 5, 'alk-379'), ('Brâkmar', 6, 'alk-380'), ('Brâkmar', 7, 'alk-381'), ('Brâkmar', 8, 'alk-382'),
    ('Brâkmar', 9, 'alk-383'), ('Brâkmar', 10, 'alk-384'), ('Brâkmar', 11, 'alk-385'), ('Brâkmar', 12, 'alk-386'), ('Brâkmar', 13, 'alk-387'), ('Brâkmar', 14, 'alk-388'),
    ('Brâkmar', 15, 'alk-389'), ('Brâkmar', 16, 'alk-390'), ('Brâkmar', 17, 'alk-391'), ('Brâkmar', 18, 'alk-392'), ('Brâkmar', 19, 'alk-393'), ('Brâkmar', 20, 'alk-394'),
    ('Brâkmar', 21, 'alk-395'), ('Brâkmar', 22, 'alk-396'), ('Brâkmar', 23, 'alk-397'), ('Brâkmar', 24, 'alk-398'), ('Brâkmar', 25, 'alk-399'), ('Brâkmar', 26, 'alk-400'),
    ('Brâkmar', 27, 'alk-401'), ('Brâkmar', 28, 'alk-402'), ('Brâkmar', 29, 'alk-403'), ('Brâkmar', 30, 'alk-404'), ('Brâkmar', 31, 'alk-405'), ('Brâkmar', 32, 'alk-406'),
    ('Brâkmar', 33, 'alk-407'), ('Brâkmar', 34, 'alk-408'), ('Brâkmar', 35, 'alk-409'), ('Brâkmar', 36, 'alk-410'), ('Brâkmar', 37, 'alk-411'), ('Brâkmar', 38, 'alk-412'),
    ('Brâkmar', 39, 'alk-413'), ('Brâkmar', 40, 'alk-414'), ('Brâkmar', 41, 'alk-246'), ('Brâkmar', 42, 'alk-247'), ('Brâkmar', 43, 'alk-248'), ('Brâkmar', 44, 'alk-250'),
    ('Brâkmar', 45, 'alk-251'), ('Brâkmar', 46, 'alk-252'), ('Brâkmar', 47, 'alk-253'), ('Brâkmar', 48, 'alk-255'), ('Brâkmar', 49, 'alk-256'), ('Brâkmar', 50, 'alk-445'),
    ('Brâkmar', 51, 'alk-267'), ('Brâkmar', 52, 'alk-268'), ('Brâkmar', 53, 'alk-446'), ('Brâkmar', 54, 'alk-270'), ('Brâkmar', 55, 'alk-271'), ('Brâkmar', 56, 'alk-275'),
    ('Brâkmar', 57, 'alk-276'), ('Brâkmar', 58, 'alk-277'), ('Brâkmar', 59, 'alk-278'), ('Brâkmar', 60, 'alk-279'), ('Brâkmar', 61, 'alk-305'), ('Brâkmar', 62, 'alk-306'),
    ('Brâkmar', 63, 'alk-307'), ('Brâkmar', 64, 'alk-308'), ('Brâkmar', 65, 'alk-309'), ('Brâkmar', 66, 'alk-310'), ('Brâkmar', 67, 'alk-313'), ('Brâkmar', 68, 'alk-314'),
    ('Brâkmar', 69, 'alk-315'), ('Brâkmar', 70, 'alk-317'), ('Brâkmar', 71, 'alk-319'), ('Brâkmar', 72, 'alk-320'), ('Brâkmar', 73, 'alk-322'), ('Brâkmar', 74, 'alk-323'),
    ('Brâkmar', 75, 'alk-327'), ('Brâkmar', 76, 'alk-324'), ('Brâkmar', 77, 'alk-329'), ('Brâkmar', 78, 'alk-330'), ('Brâkmar', 79, 'alk-331'), ('Brâkmar', 80, 'alk-332'),
    ('Brâkmar', 81, 'alk-352'), ('Brâkmar', 82, 'alk-474'), ('Brâkmar', 83, 'alk-1716'), ('Brâkmar', 84, 'alk-1718'), ('Brâkmar', 85, 'alk-1720'), ('Brâkmar', 86, 'alk-1722'),
    ('Brâkmar', 87, 'alk-1724'), ('Brâkmar', 88, 'alk-1725'), ('Brâkmar', 89, 'alk-1726'), ('Brâkmar', 90, 'alk-1727'), ('Brâkmar', 91, 'alk-1886'), ('Brâkmar', 92, 'alk-1888'),
    ('Brâkmar', 93, 'alk-1890'), ('Brâkmar', 94, 'alk-1892'), ('Brâkmar', 95, 'alk-1894'), ('Brâkmar', 96, 'alk-1896'), ('Brâkmar', 97, 'alk-1898'), ('Brâkmar', 98, 'alk-1900'),
    ('Brâkmar', 99, 'alk-1902'), ('Brâkmar', 100, 'alk-1904')
), apprentissages_ordre(camp, ordre, rang, quete_id) as (values
    ('Bonta', 'Cœur Vaillant', 1, 'alcv-433'), ('Bonta', 'Cœur Vaillant', 2, 'alcv-109'), ('Bonta', 'Cœur Vaillant', 3, 'alcv-120'),
    ('Bonta', 'Cœur Vaillant', 4, 'alcv-421'), ('Bonta', 'Cœur Vaillant', 5, 'alcv-1916'), ('Bonta', 'Esprit Salvateur', 1, 'ales-434'),
    ('Bonta', 'Esprit Salvateur', 2, 'ales-111'), ('Bonta', 'Esprit Salvateur', 3, 'ales-121'), ('Bonta', 'Esprit Salvateur', 4, 'ales-423'),
    ('Bonta', 'Esprit Salvateur', 5, 'ales-1917'), ('Bonta', 'Œil Attentif', 1, 'aloa-435'), ('Bonta', 'Œil Attentif', 2, 'aloa-110'),
    ('Bonta', 'Œil Attentif', 3, 'aloa-122'), ('Bonta', 'Œil Attentif', 4, 'aloa-425'), ('Bonta', 'Œil Attentif', 5, 'aloa-1918'),
    ('Brâkmar', 'Cœur Saignant', 1, 'alcs-436'), ('Brâkmar', 'Cœur Saignant', 2, 'alcs-112'), ('Brâkmar', 'Cœur Saignant', 3, 'alcs-123'),
    ('Brâkmar', 'Cœur Saignant', 4, 'alcs-422'), ('Brâkmar', 'Cœur Saignant', 5, 'alcs-1919'), ('Brâkmar', 'Esprit Malsain', 1, 'alem-437'),
    ('Brâkmar', 'Esprit Malsain', 2, 'alem-114'), ('Brâkmar', 'Esprit Malsain', 3, 'alem-124'), ('Brâkmar', 'Esprit Malsain', 4, 'alem-424'),
    ('Brâkmar', 'Esprit Malsain', 5, 'alem-1920'), ('Brâkmar', 'Œil Putride', 1, 'aloas-438'), ('Brâkmar', 'Œil Putride', 2, 'aloas-113'),
    ('Brâkmar', 'Œil Putride', 3, 'aloas-125'), ('Brâkmar', 'Œil Putride', 4, 'aloas-426'), ('Brâkmar', 'Œil Putride', 5, 'aloas-1921')
), en_retard as (
  select p.id
    from public.personnages p
   where p.alignement in ('Bonta', 'Brâkmar')
     and (coalesce((select min(c.numero) - 1 from chaine_alignement c
                     where c.camp = p.alignement
                       and not exists (select 1 from public.quetes_terminees q where q.personnage_id = p.id and q.quete_id = c.quete_id)), 100)
            > coalesce(p.niveau_quete_alignement, 0)
          or (p.ordre is not null
              and coalesce((select min(a.rang) - 1 from apprentissages_ordre a
                             where a.ordre = p.ordre
                               and not exists (select 1 from public.quetes_terminees q where q.personnage_id = p.id and q.quete_id = a.quete_id)), 5)
                  > coalesce(p.rang_ordre, 0)))
)
select 'table avis_personnage (003)' as element,
       case when to_regclass('public.avis_personnage') is not null then 'oui' else 'NON' end as present
union all select 'colonne membres.metamob (004)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'membres' and column_name = 'metamob') then 'oui' else 'NON' end
union all select 'table metamob_cache (004)',
       case when to_regclass('public.metamob_cache') is not null then 'oui' else 'NON' end
union all select 'colonne personnages.rang_ordre (005)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'personnages' and column_name = 'rang_ordre') then 'oui' else 'NON' end
union all select 'table aides_etapes (006)',
       case when to_regclass('public.aides_etapes') is not null then 'oui' else 'NON' end
union all select 'colonnes personnages.ocre_* (007)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'personnages' and column_name = 'ocre_saisi_le') then 'oui' else 'NON' end
union all select 'colonne personnages.doplons_depenses (008)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'personnages' and column_name = 'doplons_depenses') then 'oui' else 'NON' end
union all select 'table succes_donjon (009)',
       case when to_regclass('public.succes_donjon') is not null then 'oui' else 'NON' end
union all select 'colonne membres.bienvenue_le (010)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'membres' and column_name = 'bienvenue_le') then 'oui' else 'NON' end
union all select 'colonnes membres.statut et vu_le (011)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'membres' and column_name = 'vu_le') then 'oui' else 'NON' end
union all select 'tables annonces et annonces_participants (012)',
       case when to_regclass('public.annonces_participants') is not null then 'oui' else 'NON' end
union all select 'table annonces_invitations (013)',
       case when to_regclass('public.annonces_invitations') is not null then 'oui' else 'NON' end
union all select 'colonne annonces.visibilite (014)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'annonces' and column_name = 'visibilite') then 'oui' else 'NON' end
union all select 'colonne personnages.avitons_solde (015)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'personnages' and column_name = 'avitons_solde') then 'oui' else 'NON' end
union all select 'colonne annonces.ordre (016)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'annonces' and column_name = 'ordre') then 'oui' else 'NON' end
union all select 'colonne annonces.ordres (017)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'annonces' and column_name = 'ordres') then 'oui' else 'NON' end
union all select 'table disponibilites (018)',
       case when to_regclass('public.disponibilites') is not null then 'oui' else 'NON' end
union all select 'tables absences et liens_utiles (019)',
       case when to_regclass('public.liens_utiles') is not null and to_regclass('public.absences') is not null then 'oui' else 'NON' end
union all select 'colonnes membres.mode_daltonien et police (020)',
       case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'membres' and column_name = 'police') then 'oui' else 'NON' end
union all select 'tables brocante et brocante_interets, colonne brocante.discord_le (021)',
       case when to_regclass('public.brocante_interets') is not null and exists (select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'brocante' and column_name = 'discord_le') then 'oui' else 'NON' end
union all select 'table quetes_en_cours (022)',
       case when to_regclass('public.quetes_en_cours') is not null then 'oui' else 'NON' end
union all select 'modification des recherches de groupe réservée à l''organisateur (023)',
       case when exists (select 1 from pg_policies where tablename = 'annonces' and policyname = 'modif_annonces'
         and qual not like '%est_officier%') then 'oui' else 'NON' end
union all select 'ordre « Œil Putride » (024)',
       case when not exists (select 1 from public.personnages where ordre = 'Œil Assassin')
         and pg_get_constraintdef((select oid from pg_constraint where conname = 'ordre_coherent')) like '%Œil Putride%' then 'oui' else 'NON' end
union all select 'table metamob_archis (025)',
       case when to_regclass('public.metamob_archis') is not null then 'oui' else 'NON' end
union all select 'table songes_runs (026)',
       case when to_regclass('public.songes_runs') is not null then 'oui' else 'NON' end
union all select 'table visites, fonction compter_visite et colonne membres.hors_statistiques (027)',
       case when to_regclass('public.visites') is not null and to_regproc('public.compter_visite') is not null
         and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'membres' and column_name = 'hors_statistiques') then 'oui' else 'NON' end
union all select 'fiches d''alignement à jour des quêtes cochées (028)',
       case when (select count(*) from en_retard) = 0 then 'oui' else 'NON (' || (select count(*) from en_retard) || ' persos)' end;
