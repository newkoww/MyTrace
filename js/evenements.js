/* =========================================================
   Brive aujourd'hui : marchés, événements, rues fermées
   ---------------------------------------------------------
   L'app affiche sur la carte et dans la recherche ce qui se passe
   aujourd'hui (et dans les 7 prochains jours).

   Deux façons de donner la date :
   - un rendez-vous qui revient chaque semaine :
       jours: [2, 4, 6]   (1 = lundi ... 7 = dimanche)
   - un événement daté :
       du: "2026-12-12", au: "2026-12-13"   (au est facultatif)
   heures : debut et fin, par exemple "07:30" et "13:00" (facultatif).

   type : "marche", "evenement" ou "fermeture" (rue fermée / travaux).
   Position : mets "adresse" (l'app trouve le lieu toute seule),
   ou directement lat et lon si tu les connais.
   ========================================================= */
window.EVENEMENTS = [
  {
    titre: "Marché de Brive",
    type: "marche",
    adresse: "Place du 14 Juillet, Brive-la-Gaillarde",
    jours: [2, 4, 6],
    debut: "07:30",
    fin: "13:00",
    info: "Place du 14 Juillet et Halle Georges Brassens. Circulation et stationnement chargés le matin."
  },
  // {
  //   titre: "Rue fermée pour travaux",
  //   type: "fermeture",
  //   adresse: "Avenue de Paris, Brive-la-Gaillarde",
  //   du: "2026-12-07", au: "2026-12-11",
  //   info: "Déviation par le boulevard"
  // },
];
