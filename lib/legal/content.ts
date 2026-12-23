import type { LegalKey } from './details';

/**
 * The text of /privacy and /terms. `{name}` is filled from details.ts.
 *
 * It describes what the site does today. When a feature starts collecting,
 * showing or sharing something new, this text has to change with it.
 */
export type LegalBlock = string | { list: string[] } | { table: { head: string[]; rows: string[][] } };
export type LegalSection = { id: string; title: string; body: LegalBlock[] };
export type LegalPage = { title: string; intro: string; sections: LegalSection[] };
export type LegalPageName = 'privacy' | 'terms';

/** Keeps `{name}` in the text tied to a real entry in details.ts. */
export const LEGAL_TOKEN = /\{(\w+)\}/g;
export const tokensIn = (text: string) => Array.from(text.matchAll(LEGAL_TOKEN), (m) => m[1] as LegalKey);

const privacyFr: LegalPage = {
  title: 'Confidentialité',
  intro: 'Cette page explique quelles informations MotoPayee recueille, pourquoi, qui les voit et comment les faire corriger ou supprimer.',
  sections: [
    { id: 'responsable', title: 'Qui est responsable de vos données', body: [
      '{companyName}, {address}, exploite MotoPayee et décide de l’utilisation de vos données. Pour toute question sur vos données : {privacyContact}.',
    ] },
    { id: 'collecte', title: 'Ce que nous recueillons', body: [
      { table: { head: ['Quand vous…', 'Nous recueillons'], rows: [
        ['Créez un compte', 'Nom, email, mot de passe (enregistré sous une forme illisible), rôle, téléphone, ville et langue si vous les donnez, code de parrainage.'],
        ['Demandez une voiture, un rappel ou une inspection', 'Nom, téléphone, email et ville si vous les donnez, le véhicule recherché, votre budget et votre message.'],
        ['Demandez un financement', 'Pièce d’identité, justificatif de revenus, relevés bancaires, justificatif de domicile, tranche de revenus et durée souhaitée.'],
        ['Vendez ou louez un véhicule', 'Informations, photos et documents du véhicule, pièce d’identité, prix et ville.'],
        ['Importez un véhicule', 'Le véhicule souhaité, votre budget, votre ville, et les documents d’achat, de transport et de douane.'],
        ['Payez', 'Montant, numéro Mobile Money, référence et résultat du paiement. Nous ne demandons jamais votre code secret.'],
        ['Écrivez à un utilisateur ou laissez un avis', 'Le contenu de vos messages et de vos avis.'],
        ['Naviguez sur le site', 'Les annonces vues, les clics sur les boutons de contact, votre adresse IP pour limiter les abus, et les erreurs techniques.'],
      ] } },
    ] },
    { id: 'utilisation', title: 'Pourquoi nous les utilisons', body: [
      { list: [
        'Répondre à vos demandes et vous rappeler.',
        'Publier et vérifier les annonces.',
        'Préparer et suivre votre dossier de financement, votre location ou votre import.',
        'Recevoir et confirmer les paiements.',
        'Vous envoyer des SMS sur votre dossier et les alertes que vous avez créées.',
        'Vous proposer des véhicules proches de ceux que vous avez vus.',
        'Prévenir la fraude, protéger les comptes et corriger les pannes.',
      ] },
      'Nous utilisons ces données avec votre accord, que vous donnez en remplissant un formulaire ou en déposant un document, ou lorsque la loi nous y oblige. Vous pouvez retirer votre accord à tout moment. Nous ne pourrons alors plus traiter la demande concernée.',
    ] },
    { id: 'public', title: 'Ce que tout le monde peut voir', body: [
      'Si vous publiez une annonce, les visiteurs voient le véhicule, ses photos, son prix et sa ville. Votre nom peut apparaître, et votre numéro de téléphone s’ouvre depuis les boutons WhatsApp ou d’appel.',
      'Si vous laissez un avis, il est publié avec votre nom.',
      'Vos documents ne sont jamais publiés.',
    ] },
    { id: 'documents', title: 'Qui peut ouvrir vos documents', body: [
      { list: [
        'Financement (identité, revenus, banque) : vous, les administrateurs de MotoPayee et la personne chargée de vérifier votre dossier.',
        'Documents d’un véhicule à vendre : le vendeur, les administrateurs et les agents chargés de l’annonce.',
        'Documents d’import : l’acheteur et les administrateurs.',
      ] },
      'Chaque ouverture d’un document est enregistrée avec le nom de la personne.',
    ] },
    { id: 'partage', title: 'Avec qui nous partageons vos données', body: [
      { list: [
        'L’institution de microfinance à laquelle nous transmettons votre dossier : votre nom, vos coordonnées, le véhicule, les conditions demandées et les paiements liés au dossier. Elle peut avoir besoin de vos documents pour décider.',
        'L’autre partie d’une location ou d’une vente : les informations nécessaires pour vous joindre et réaliser l’opération.',
        'Les partenaires d’import, de transport et de douane, si vous commandez un import.',
        'Nos prestataires techniques : Supabase (base de données et fichiers), Vercel (hébergement du site), Africa’s Talking (SMS), MTN Mobile Money et Orange Money (paiements).',
        'WhatsApp, si vous choisissez de nous écrire ou d’écrire à un vendeur par cette application.',
        'Les autorités, lorsque la loi nous y oblige.',
      ] },
      'Un partenaire financier peut nous verser une commission lorsqu’un financement est accordé et versé.',
    ] },
    { id: 'pays', title: 'Où vos données sont conservées', body: [
      'Nos prestataires conservent et traitent des données hors du Cameroun. La base de données et les fichiers se trouvent dans ce pays : {databaseCountry}. Le site est servi depuis les États-Unis.',
    ] },
    { id: 'duree', title: 'Combien de temps nous les gardons', body: [
      { table: { head: ['Données', 'Durée'], rows: [
        ['Dossier de financement refusé ou annulé, avec ses documents', '{keepRefused}'],
        ['Dossier terminé, paiements et factures', '{keepCompleted}'],
        ['Demandes de voiture, de rappel ou d’inspection sans suite', '{keepRequests}'],
        ['Compte inactif', '{keepInactive}'],
        ['Annonces vues et journaux techniques', '{keepHistory}'],
      ] } },
      'Nous pouvons garder certaines données plus longtemps si la loi l’exige ou pour régler un litige.',
    ] },
    { id: 'droits', title: 'Vos droits', body: [
      'Vous pouvez nous demander :',
      { list: [
        'une copie des données que nous avons sur vous ;',
        'de corriger une information fausse ;',
        'de supprimer vos données ou votre compte ;',
        'd’arrêter une utilisation, ou de retirer votre accord ;',
        'de recevoir vos données dans un format réutilisable ;',
        'qu’une personne examine une décision prise automatiquement.',
      ] },
      'Écrivez à {privacyContact}. Nous répondons dans ce délai : {answerTime}. Nous pouvons vous demander de prouver votre identité, pour ne pas donner vos données à quelqu’un d’autre.',
      'Si notre réponse ne vous convient pas, vous pouvez vous adresser à l’autorité camerounaise chargée de la protection des données ou à la justice.',
    ] },
    { id: 'appareil', title: 'Ce que nous enregistrons sur votre appareil', body: [
      { table: { head: ['Élément', 'Utilité', 'Durée'], rows: [
        ['Cookies de connexion', 'Vous garder connecté', '1 heure à 7 jours'],
        ['Cookie de langue', 'Retenir le français ou l’anglais', '1 an'],
        ['Liste de comparaison', 'Retenir les véhicules à comparer', 'Jusqu’à suppression'],
        ['Identifiant de visite aléatoire', 'Ne pas compter deux fois le même contact', 'Jusqu’à suppression'],
        ['Message d’installation', 'Ne pas l’afficher trop souvent', 'Jusqu’à suppression'],
      ] } },
      'Nous n’utilisons pas de cookies publicitaires.',
    ] },
    { id: 'securite', title: 'Comment nous protégeons vos données', body: [
      'Le site utilise une connexion chiffrée. Vos documents sont conservés dans un espace privé et chaque lien d’ouverture expire après une minute. Aucun système n’est totalement sûr. En cas d’incident touchant vos données, nous vous informerons, ainsi que l’autorité compétente.',
    ] },
    { id: 'mineurs', title: 'Mineurs', body: [
      'MotoPayee s’adresse aux personnes de 18 ans et plus. Si un mineur nous a envoyé des données, écrivez-nous et nous les supprimerons.',
    ] },
    { id: 'changements', title: 'Modifications', body: [
      'Si nous changeons cette page, nous modifierons la date. Si le changement est important, nous vous préviendrons avant qu’il s’applique. Version en vigueur depuis : {effectiveDate}.',
    ] },
  ],
};

const privacyEn: LegalPage = {
  title: 'Privacy',
  intro: 'This page explains what information MotoPayee collects, why, who sees it, and how to have it corrected or deleted.',
  sections: [
    { id: 'responsable', title: 'Who is responsible for your data', body: [
      '{companyName}, {address}, runs MotoPayee and decides how your data is used. For any question about your data: {privacyContact}.',
    ] },
    { id: 'collecte', title: 'What we collect', body: [
      { table: { head: ['When you…', 'We collect'], rows: [
        ['Create an account', 'Name, email, password (stored in an unreadable form), role, phone, city and language if you give them, referral code.'],
        ['Request a car, a call back or an inspection', 'Name, phone, email and city if you give them, the vehicle you want, your budget and your message.'],
        ['Apply for financing', 'Identity document, proof of income, bank statements, proof of address, income band and preferred period.'],
        ['Sell or rent out a vehicle', 'Vehicle details, photos and documents, identity document, price and city.'],
        ['Import a vehicle', 'The vehicle you want, your budget, your city, and purchase, shipping and customs documents.'],
        ['Pay', 'Amount, Mobile Money number, reference and result of the payment. We never ask for your secret code.'],
        ['Message a user or leave a review', 'The content of your messages and reviews.'],
        ['Browse the site', 'Listings viewed, clicks on contact buttons, your IP address to limit abuse, and technical errors.'],
      ] } },
    ] },
    { id: 'utilisation', title: 'Why we use it', body: [
      { list: [
        'To answer your requests and call you back.',
        'To publish and check listings.',
        'To prepare and follow your financing application, rental or import.',
        'To receive and confirm payments.',
        'To send you SMS messages about your application and the alerts you created.',
        'To suggest vehicles similar to those you have viewed.',
        'To prevent fraud, protect accounts and fix faults.',
      ] },
      'We use this data with your agreement, which you give by filling in a form or uploading a document, or when the law requires it. You can withdraw your agreement at any time. We will then be unable to process the request concerned.',
    ] },
    { id: 'public', title: 'What everyone can see', body: [
      'If you publish a listing, visitors see the vehicle, its photos, its price and its city. Your name may appear, and your phone number opens from the WhatsApp or call buttons.',
      'If you leave a review, it is published with your name.',
      'Your documents are never published.',
    ] },
    { id: 'documents', title: 'Who can open your documents', body: [
      { list: [
        'Financing (identity, income, bank): you, MotoPayee administrators and the person assigned to check your application.',
        'Documents for a vehicle on sale: the seller, administrators and the staff assigned to the listing.',
        'Import documents: the buyer and administrators.',
      ] },
      'Each time a document is opened, we record who opened it.',
    ] },
    { id: 'partage', title: 'Who we share your data with', body: [
      { list: [
        'The microfinance institution we send your application to: your name, your contact details, the vehicle, the terms requested and the payments linked to the application. It may need your documents to decide.',
        'The other party to a rental or a sale: the information needed to reach you and complete it.',
        'Import, shipping and customs partners, if you order an import.',
        'Our technical providers: Supabase (database and files), Vercel (website hosting), Africa’s Talking (SMS), MTN Mobile Money and Orange Money (payments).',
        'WhatsApp, if you choose to message us or a seller through that app.',
        'The authorities, when the law requires it.',
      ] },
      'A financing partner may pay us a commission when financing is approved and paid out.',
    ] },
    { id: 'pays', title: 'Where your data is kept', body: [
      'Our providers store and process data outside Cameroon. The database and files are in this country: {databaseCountry}. The website is served from the United States.',
    ] },
    { id: 'duree', title: 'How long we keep it', body: [
      { table: { head: ['Data', 'Period'], rows: [
        ['Refused or cancelled financing application, with its documents', '{keepRefused}'],
        ['Completed application, payments and invoices', '{keepCompleted}'],
        ['Car, call back or inspection requests that went no further', '{keepRequests}'],
        ['Inactive account', '{keepInactive}'],
        ['Listings viewed and technical logs', '{keepHistory}'],
      ] } },
      'We may keep some data longer if the law requires it or to settle a dispute.',
    ] },
    { id: 'droits', title: 'Your rights', body: [
      'You can ask us:',
      { list: [
        'for a copy of the data we hold about you;',
        'to correct information that is wrong;',
        'to delete your data or your account;',
        'to stop a use, or to withdraw your agreement;',
        'to give you your data in a reusable format;',
        'to have a person review a decision made automatically.',
      ] },
      'Write to {privacyContact}. We answer within: {answerTime}. We may ask you to prove your identity, so that we do not give your data to someone else.',
      'If you are not satisfied with our answer, you can turn to the Cameroonian data protection authority or to the courts.',
    ] },
    { id: 'appareil', title: 'What we store on your device', body: [
      { table: { head: ['Item', 'Purpose', 'Period'], rows: [
        ['Login cookies', 'Keep you logged in', '1 hour to 7 days'],
        ['Language cookie', 'Remember French or English', '1 year'],
        ['Comparison list', 'Remember the vehicles you compare', 'Until deleted'],
        ['Random visit identifier', 'Avoid counting the same contact twice', 'Until deleted'],
        ['Install message', 'Avoid showing it too often', 'Until deleted'],
      ] } },
      'We do not use advertising cookies.',
    ] },
    { id: 'securite', title: 'How we protect your data', body: [
      'The site uses an encrypted connection. Your documents are kept in a private space, and each link to open one expires after a minute. No system is completely secure. If an incident affects your data, we will tell you and the competent authority.',
    ] },
    { id: 'mineurs', title: 'Minors', body: [
      'MotoPayee is for people aged 18 and over. If a minor has sent us data, write to us and we will delete it.',
    ] },
    { id: 'changements', title: 'Changes', body: [
      'If we change this page, we will change the date. If the change is important, we will tell you before it applies. In force since: {effectiveDate}.',
    ] },
  ],
};

const termsFr: LegalPage = {
  title: 'Conditions d’utilisation',
  intro: 'Ces conditions s’appliquent lorsque vous utilisez MotoPayee pour acheter, vendre, louer, importer ou faire financer un véhicule.',
  sections: [
    { id: 'editeur', title: 'Qui nous sommes', body: [
      { table: { head: ['Information', 'Détail'], rows: [
        ['Société', '{companyName}'], ['Siège', '{address}'], ['RCCM', '{registration}'], ['Numéro de contribuable', '{taxNumber}'],
        ['Capital social', '{capital}'], ['Email', '{email}'], ['Téléphone', '{phone}'],
      ] } },
    ] },
    { id: 'role', title: 'Le rôle de MotoPayee', body: [
      'MotoPayee met en relation des acheteurs, des vendeurs, des loueurs, des locataires et des institutions financières, et suit leurs dossiers.',
      { list: [
        'Sauf si l’annonce dit le contraire, nous ne sommes pas le vendeur ni le propriétaire du véhicule.',
        'Nous n’accordons pas de crédit. La décision appartient à l’institution financière.',
        'La vente est conclue entre l’acheteur et le vendeur. La location est conclue entre le locataire et le propriétaire.',
      ] },
    ] },
    { id: 'compte', title: 'Votre compte', body: [
      'Vous devez avoir au moins 18 ans et donner des informations exactes. Gardez votre mot de passe secret et prévenez-nous si quelqu’un utilise votre compte. Certaines demandes ne nécessitent pas de compte.',
    ] },
    { id: 'annonces', title: 'Publier une annonce', body: [
      'En publiant une annonce, vous confirmez que :',
      { list: [
        'le véhicule vous appartient ou vous avez le droit de le vendre ou de le louer ;',
        'le prix, le kilométrage, l’état et les photos correspondent au véhicule ;',
        'vous signalez les défauts, dettes ou litiges que vous connaissez ;',
        'vous nous autorisez à afficher le texte et les photos pour présenter le véhicule.',
      ] },
      'Nous revoyons les annonces avant leur publication. Nous pouvons demander une preuve, refuser une annonce ou la retirer.',
    ] },
    { id: 'labels', title: 'Ce que nos vérifications veulent dire', body: [
      'Une annonce revue n’est pas forcément une annonce dont le véhicule a été inspecté ou les documents contrôlés. Chaque label a un sens précis, expliqué sur la page des labels de confiance.',
      'Une inspection décrit l’état visible du véhicule le jour où elle est faite. Avant de payer, voyez le véhicule, essayez-le et contrôlez ses documents.',
    ] },
    { id: 'demande', title: 'Demander une voiture', body: [
      'Votre demande est gratuite et ne vous oblige pas à acheter. Nous ne pouvons pas promettre de trouver le véhicule recherché.',
    ] },
    { id: 'financement', title: 'Financement', body: [
      'Les simulations et l’éligibilité affichées sont des indications, pas une offre de crédit. L’institution financière peut demander d’autres documents, refuser le dossier ou proposer d’autres conditions. Le contrat de crédit que vous signez avec elle fixe le taux, les frais et les remboursements.',
      'Vos documents et vos déclarations doivent être vrais. Un faux document entraîne l’arrêt du dossier et peut être signalé aux autorités.',
    ] },
    { id: 'location', title: 'Location', body: [
      'Une réservation est ferme lorsqu’elle est confirmée. Avant de prendre le véhicule, vérifiez avec le propriétaire l’assurance, le permis exigé, la caution et l’état du véhicule.',
      'La caution est versée au propriétaire et conservée par lui, sauf accord écrit différent. Il décide de sa restitution selon ce que vous avez convenu.',
      'Annulation : {refundHire}.',
    ] },
    { id: 'import', title: 'Import depuis les États-Unis', body: [
      'Un devis indique le prix du véhicule, le transport, nos frais et une estimation de la douane et du port. Il est valable jusqu’à la date affichée. Les frais de douane et de port peuvent changer, et les dates de livraison sont des estimations.',
      'La commande avance après le paiement de l’acompte. Le solde est dû avant l’achat final du véhicule.',
      'Remboursement de l’acompte : {refundImport}.',
    ] },
    { id: 'paiements', title: 'Prix et paiements', body: [
      'Nos frais et leur montant sont affichés avant que vous payiez. Payez uniquement par les moyens indiqués dans votre dossier et gardez la référence. Un paiement est pris en compte une fois confirmé.',
      'Nous ne vous demanderons jamais votre code secret Mobile Money.',
      'Remboursement de nos frais : {refundFees}.',
    ] },
    { id: 'interdits', title: 'Ce qui est interdit', body: [
      { list: [
        'Proposer un véhicule volé ou une annonce trompeuse.',
        'Utiliser l’identité ou les documents d’une autre personne.',
        'Menacer, harceler ou escroquer un utilisateur.',
        'Copier les données du site en masse ou essayer d’en contourner la sécurité.',
      ] },
      'En cas d’abus, nous pouvons suspendre une annonce ou un compte. Nous vous en donnons la raison, sauf si la loi ou une enquête l’empêche.',
    ] },
    { id: 'responsabilite', title: 'Responsabilité', body: [
      'Nous répondons des services que nous rendons nous-mêmes. Les vendeurs, propriétaires, locataires et institutions financières répondent de leurs informations, de leurs véhicules et de leurs engagements.',
      'Le site peut être indisponible pendant une panne ou une mise à jour. Rien dans ces conditions ne réduit les droits que la loi vous donne, y compris un droit de rétractation lorsqu’il s’applique.',
    ] },
    { id: 'fin', title: 'Fermer votre compte', body: [
      'Vous pouvez demander la fermeture de votre compte à tout moment en écrivant à {email}. Les paiements et engagements en cours restent dus.',
    ] },
    { id: 'droit', title: 'Litiges', body: [
      'Écrivez-nous d’abord à {email} pour que nous cherchions une solution. Le droit camerounais s’applique. À défaut d’accord, le litige est porté devant le tribunal compétent de {courts}.',
    ] },
    { id: 'changements', title: 'Modifications', body: [
      'Si nous changeons ces conditions, nous modifierons la date et vous préviendrons des changements importants avant qu’ils s’appliquent. Une opération déjà commencée garde les conditions acceptées au départ. Version en vigueur depuis : {effectiveDate}.',
    ] },
  ],
};

const termsEn: LegalPage = {
  title: 'Terms of use',
  intro: 'These terms apply when you use MotoPayee to buy, sell, rent, import or finance a vehicle.',
  sections: [
    { id: 'editeur', title: 'Who we are', body: [
      { table: { head: ['Information', 'Details'], rows: [
        ['Company', '{companyName}'], ['Registered address', '{address}'], ['Trade register (RCCM)', '{registration}'], ['Taxpayer number', '{taxNumber}'],
        ['Share capital', '{capital}'], ['Email', '{email}'], ['Phone', '{phone}'],
      ] } },
    ] },
    { id: 'role', title: 'What MotoPayee does', body: [
      'MotoPayee connects buyers, sellers, rental owners, renters and financial institutions, and follows their applications.',
      { list: [
        'Unless the listing says otherwise, we are neither the seller nor the owner of the vehicle.',
        'We do not grant credit. The decision belongs to the financial institution.',
        'A sale is agreed between the buyer and the seller. A rental is agreed between the renter and the owner.',
      ] },
    ] },
    { id: 'compte', title: 'Your account', body: [
      'You must be at least 18 and give accurate information. Keep your password secret and tell us if someone else uses your account. Some requests do not need an account.',
    ] },
    { id: 'annonces', title: 'Posting a listing', body: [
      'By posting a listing, you confirm that:',
      { list: [
        'the vehicle is yours, or you have the right to sell it or rent it out;',
        'the price, mileage, condition and photos match the vehicle;',
        'you report any defects, debts or disputes you know about;',
        'you allow us to display the text and photos to present the vehicle.',
      ] },
      'We review listings before they are published. We may ask for proof, refuse a listing or remove it.',
    ] },
    { id: 'labels', title: 'What our checks mean', body: [
      'A reviewed listing does not always mean that the vehicle was inspected or its documents checked. Each label has a precise meaning, explained on the trust labels page.',
      'An inspection describes the visible condition of the vehicle on the day it is done. Before you pay, see the vehicle, test it and check its documents.',
    ] },
    { id: 'demande', title: 'Requesting a car', body: [
      'Your request is free and does not oblige you to buy. We cannot promise to find the vehicle you want.',
    ] },
    { id: 'financement', title: 'Financing', body: [
      'Estimates and eligibility shown on the site are indications, not a credit offer. The financial institution may ask for more documents, refuse the application or offer other terms. The credit agreement you sign with it sets the rate, fees and repayments.',
      'Your documents and statements must be true. A false document stops the application and may be reported to the authorities.',
    ] },
    { id: 'location', title: 'Rental', body: [
      'A booking is firm once it is confirmed. Before taking the vehicle, check the insurance, the licence required, the deposit and the condition of the vehicle with the owner.',
      'The deposit is paid to the owner and kept by the owner, unless agreed otherwise in writing. The owner decides on its return according to what you agreed.',
      'Cancellation: {refundHire}.',
    ] },
    { id: 'import', title: 'Import from the United States', body: [
      'A quote shows the vehicle price, shipping, our fees and an estimate of customs and port costs. It is valid until the date shown. Customs and port costs can change, and delivery dates are estimates.',
      'The order moves forward after the deposit is paid. The balance is due before the final purchase of the vehicle.',
      'Refund of the deposit: {refundImport}.',
    ] },
    { id: 'paiements', title: 'Prices and payments', body: [
      'Our fees and their amount are shown before you pay. Pay only by the methods shown in your application and keep the reference. A payment counts once it is confirmed.',
      'We will never ask for your Mobile Money secret code.',
      'Refund of our fees: {refundFees}.',
    ] },
    { id: 'interdits', title: 'What is not allowed', body: [
      { list: [
        'Offering a stolen vehicle or a misleading listing.',
        'Using another person’s identity or documents.',
        'Threatening, harassing or defrauding a user.',
        'Copying the site’s data in bulk or trying to get around its security.',
      ] },
      'In case of abuse, we may suspend a listing or an account. We give you the reason, unless the law or an investigation prevents it.',
    ] },
    { id: 'responsabilite', title: 'Responsibility', body: [
      'We answer for the services we provide ourselves. Sellers, owners, renters and financial institutions answer for their information, their vehicles and their commitments.',
      'The site may be unavailable during a fault or an update. Nothing in these terms reduces the rights the law gives you, including a right of withdrawal where it applies.',
    ] },
    { id: 'fin', title: 'Closing your account', body: [
      'You can ask us to close your account at any time by writing to {email}. Payments and commitments already in progress remain due.',
    ] },
    { id: 'droit', title: 'Disputes', body: [
      'Write to us first at {email} so that we can look for a solution. Cameroonian law applies. If we cannot agree, the dispute goes to the competent court of {courts}.',
    ] },
    { id: 'changements', title: 'Changes', body: [
      'If we change these terms, we will change the date and tell you about important changes before they apply. A transaction already under way keeps the terms accepted at the start. In force since: {effectiveDate}.',
    ] },
  ],
};

export const LEGAL_CONTENT: Record<LegalPageName, Record<'fr' | 'en', LegalPage>> = {
  privacy: { fr: privacyFr, en: privacyEn },
  terms: { fr: termsFr, en: termsEn },
};
