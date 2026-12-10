// Grammar sheets shown in the "Apprendre" tab. Edit freely: **bold** is supported in text.
// quiz: a = index of the correct option.
window.FA_LESSONS = [
  {
    id: "adverbes-ment",
    emoji: "🪄",
    title: "Former les adverbes en -ment",
    level: "B1–B2",
    intro: "La plupart des adverbes de manière se forment à partir d'un adjectif. Il y a quatre règles à connaître.",
    blocks: [
      { h: "Règle générale : adjectif féminin + -ment", rules: [
        "lent → lente → **lentement**",
        "heureux → heureuse → **heureusement**",
        "sérieux → sérieuse → **sérieusement**",
      ] },
      { h: "Adjectif terminé par une voyelle : masculin + -ment", rules: [
        "vrai → **vraiment**, poli → **poliment**, absolu → **absolument**",
      ] },
      { h: "-ant → -amment, -ent → -emment", rules: [
        "courant → **couramment**, constant → **constamment**",
        "évident → **évidemment**, prudent → **prudemment**",
        "Les deux se prononcent [amɑ̃]. Exception : lent → lentement.",
      ] },
      { h: "Quelques adverbes en -ément et irréguliers", rules: [
        "précis → **précisément**, énorme → **énormément**, profond → **profondément**",
        "gentil → **gentiment**, bref → **brièvement**",
        "bon → **bien**, mauvais → **mal**, meilleur → **mieux**",
      ] },
      { h: "Où placer l'adverbe ?", rules: [
        "Après le verbe conjugué : Il parle **couramment** anglais.",
        "Aux temps composés, les adverbes courts se placent entre l'auxiliaire et le participe : Il a **bien** compris.",
        "Les adverbes longs se placent souvent après : Il a répondu **calmement**.",
      ] },
    ],
    examples: [
      ["Elle s'exprime couramment en trois langues.", "She speaks three languages fluently."],
      ["Évidemment, personne ne l'avait prévenu.", "Obviously, nobody had warned him."],
    ],
    tip: "On n'écrit jamais « évidement » avec un seul m : -ent → -emment, toujours deux m.",
    quiz: [
      { q: "évident → ?", options: ["évidement", "évidemment", "évidentement"], a: 1, why: "-ent → -emment." },
      { q: "gentil → ?", options: ["gentillement", "gentilement", "gentiment"], a: 2, why: "Forme irrégulière : gentiment." },
      { q: "précis → ?", options: ["précisément", "précisement", "précisemment"], a: 0, why: "Fait partie des adverbes en -ément." },
    ],
  },
  {
    id: "adverbes-utiles",
    emoji: "🧭",
    title: "Adverbes utiles pour le niveau B2/C1",
    level: "B2–C1",
    intro: "Quelques adverbes et locutions qui rendent ton français plus précis et plus naturel.",
    blocks: [
      { h: "Le temps", rules: [
        "**désormais / dorénavant** : à partir de maintenant (from now on)",
        "**auparavant** : avant (beforehand)",
        "**aussitôt** : immédiatement après (straight away)",
        "**jadis / autrefois** : il y a longtemps (formerly)",
      ] },
      { h: "Le degré et la quantité", rules: [
        "**davantage** : plus (more), souvent en fin de phrase : Il faut travailler davantage.",
        "**quasiment** : presque (almost)",
        "**ne… guère** : presque pas (hardly) : Il ne parle guère.",
        "**tant / autant** : tellement, la même quantité",
      ] },
      { h: "La logique du discours", rules: [
        "**d'ailleurs** : de plus, du reste (besides)",
        "**pourtant** : malgré cela (yet)",
        "**quand même** : malgré tout (still, anyway)",
        "**plutôt** : de préférence (rather)",
      ] },
      { h: "Pièges d'orthographe", rules: [
        "**davantage** (adverbe) ≠ **d'avantage** (de + le nom avantage) : Il n'a pas d'avantage à cela.",
        "**plutôt** (rather) ≠ **plus tôt** (earlier) : Je suis arrivé plus tôt.",
      ] },
    ],
    examples: [
      ["Désormais, les réunions auront lieu le lundi.", "From now on, meetings will take place on Mondays."],
      ["Il ne sort guère depuis l'hiver.", "He has hardly gone out since winter."],
    ],
    tip: "« Davantage que » s'emploie, mais à l'écrit soutenu on préfère « plus que ».",
    quiz: [
      { q: "Je préfère ___ le thé que le café.", options: ["plus tôt", "plutôt", "plus-tôt"], a: 1, why: "Plutôt = de préférence." },
      { q: "« Désormais » signifie…", options: ["autrefois", "à partir de maintenant", "rarement"], a: 1, why: "Désormais = dorénavant." },
      { q: "Il faudrait réfléchir ___.", options: ["davantage", "d'avantage", "d'avantages"], a: 0, why: "Adverbe = davantage, en un mot." },
    ],
  },
  {
    id: "etre-avoir",
    emoji: "🚪",
    title: "Passé composé : être ou avoir ?",
    level: "B1",
    intro: "La grande majorité des verbes utilisent avoir. Une petite liste de verbes, et tous les verbes pronominaux, utilisent être.",
    blocks: [
      { h: "Les verbes avec être", rules: [
        "Mouvement ou changement d'état : aller, venir, arriver, partir, entrer, sortir, monter, descendre, naître, mourir, rester, tomber, retourner, devenir, revenir, rentrer, passer.",
        "Tous les verbes pronominaux : je **me suis** levé·e, ils **se sont** rencontrés.",
      ] },
      { h: "Avec être, le participe s'accorde avec le sujet", rules: [
        "Elle est **partie**. Ils sont **arrivés**. Elles sont **venues**.",
      ] },
      { h: "Attention : avec un complément d'objet, on passe à avoir", rules: [
        "Je **suis** sorti·e. / J'**ai** sorti la poubelle.",
        "Elle **est** montée. / Elle **a** monté les valises.",
        "Valable pour : monter, descendre, sortir, rentrer, passer, retourner.",
      ] },
    ],
    examples: [
      ["Nous sommes rentrés très tard.", "We came home very late."],
      ["Nous avons rentré les chaises avant la pluie.", "We brought the chairs in before the rain."],
    ],
    tip: "Pour retenir la liste, pense à une maison : on y entre, on monte, on descend, on sort, on naît, on meurt…",
    quiz: [
      { q: "Hier, elle ___ partie tôt.", options: ["a", "est", "était"], a: 1, why: "Partir = mouvement → être." },
      { q: "J'___ descendu les cartons à la cave.", options: ["ai", "suis", "me suis"], a: 0, why: "COD (les cartons) → avoir." },
      { q: "Ils se ___ rencontrés à Lisbonne.", options: ["ont", "sont", "avaient"], a: 1, why: "Verbe pronominal → être." },
    ],
  },
  {
    id: "accord-participe",
    emoji: "🎯",
    title: "Accord du participe passé avec avoir",
    level: "B2",
    intro: "Avec avoir, le participe ne s'accorde jamais avec le sujet. Il s'accorde seulement avec le complément d'objet direct (COD) placé avant le verbe.",
    blocks: [
      { h: "COD après le verbe : pas d'accord", rules: [
        "Elle a **écrit** des lettres.",
      ] },
      { h: "COD avant le verbe : accord", rules: [
        "Les lettres **qu'**elle a **écrites**. (que = les lettres)",
        "Ces photos, je **les** ai **vues**. (les = les photos)",
        "**Quelles** villes as-tu **visitées** ?",
      ] },
      { h: "Exceptions", rules: [
        "Pas d'accord avec **en** : Des pommes ? J'en ai **mangé**.",
        "Pas d'accord avec un COI : Je **leur** ai **parlé**.",
      ] },
    ],
    examples: [
      ["La décision qu'ils ont prise est courageuse.", "The decision they made is brave."],
      ["Tes clés ? Je les ai mises sur la table.", "Your keys? I put them on the table."],
    ],
    tip: "Pose la question « quoi ? » après le verbe. Si la réponse se trouve avant le verbe, on accorde.",
    quiz: [
      { q: "Les fautes que tu as ___…", options: ["fait", "faites", "faits"], a: 1, why: "que = les fautes (fém. plur.), placé avant." },
      { q: "Des livres, j'en ai ___ beaucoup.", options: ["lu", "lus", "lues"], a: 0, why: "Pas d'accord avec en." },
      { q: "Elle a ___ une maison.", options: ["acheté", "achetée", "achetés"], a: 0, why: "COD placé après → pas d'accord." },
    ],
  },
  {
    id: "imparfait-pc",
    emoji: "🎬",
    title: "Imparfait ou passé composé ?",
    level: "B1–B2",
    intro: "Imagine un film : l'imparfait est le décor, le passé composé raconte les actions qui font avancer l'histoire.",
    blocks: [
      { h: "Imparfait : le décor", rules: [
        "Description : Il **faisait** beau, la rue **était** calme.",
        "Habitude : Chaque été, nous **allions** à la mer.",
        "Action en cours, interrompue : Je **lisais**…",
      ] },
      { h: "Passé composé : les événements", rules: [
        "Action ponctuelle et terminée : … quand le téléphone **a sonné**.",
        "Succession d'actions : Il **est entré**, **a enlevé** son manteau et **s'est assis**.",
        "Durée précise : J'**ai vécu** trois ans à Paris.",
      ] },
      { h: "Mots indicateurs", rules: [
        "Imparfait : autrefois, d'habitude, tous les jours, à l'époque, pendant que.",
        "Passé composé : soudain, tout à coup, un jour, hier, en 2019, pendant trois ans.",
      ] },
    ],
    examples: [
      ["Je dormais quand tu as appelé.", "I was sleeping when you called."],
      ["À l'époque, on n'avait pas de téléphone portable.", "Back then, we didn't have mobile phones."],
    ],
    tip: "« Pendant trois ans » + action terminée = passé composé, même si c'est long.",
    quiz: [
      { q: "Quand j'étais petit, je ___ au foot tous les samedis.", options: ["ai joué", "jouais", "jouerai"], a: 1, why: "Habitude dans le passé → imparfait." },
      { q: "Soudain, la lumière ___.", options: ["s'éteignait", "s'est éteinte", "s'éteint"], a: 1, why: "Action soudaine et ponctuelle → passé composé." },
      { q: "Il ___ quand je suis arrivé.", options: ["pleuvait", "a plu", "pleuvra"], a: 0, why: "Décor, action en cours → imparfait." },
    ],
  },
  {
    id: "subjonctif",
    emoji: "💭",
    title: "Quand utiliser le subjonctif",
    level: "B2",
    intro: "Le subjonctif exprime ce qui n'est pas présenté comme un fait : une volonté, une émotion, un doute, un but. Il apparaît presque toujours après « que ».",
    blocks: [
      { h: "Formation", rules: [
        "Radical de « ils » au présent + -e, -es, -e, -ions, -iez, -ent.",
        "ils finissent → que je **finisse**, ils prennent → que je **prenne**.",
        "Irréguliers à connaître : être (sois), avoir (aie), aller (aille), faire (fasse), pouvoir (puisse), savoir (sache), vouloir (veuille).",
      ] },
      { h: "Après…", rules: [
        "La volonté et la nécessité : il faut que, vouloir que, exiger que, souhaiter que.",
        "L'émotion : être content que, regretter que, avoir peur que.",
        "Le doute : douter que, il est possible que, ne pas penser que.",
        "Certaines conjonctions : bien que, pour que, afin que, avant que, à condition que, sans que.",
      ] },
      { h: "Mais l'indicatif après…", rules: [
        "penser que, croire que, être sûr que (à l'affirmatif) : Je pense qu'il **viendra**.",
        "espérer que : J'espère qu'il **fera** beau.",
        "**après que** : Après qu'il **est parti**… (indicatif, même si on entend souvent le subjonctif).",
      ] },
    ],
    examples: [
      ["Il faut que tu sois prêt à huit heures.", "You have to be ready at eight."],
      ["Bien qu'il fasse froid, nous sortirons.", "Although it is cold, we will go out."],
    ],
    tip: "Si le sujet est le même dans les deux parties, on utilise l'infinitif : Je veux partir (pas « je veux que je parte »).",
    quiz: [
      { q: "Je veux que tu ___ la vérité.", options: ["dis", "dises", "diras"], a: 1, why: "Volonté → subjonctif." },
      { q: "J'espère qu'il ___ beau demain.", options: ["fasse", "fera", "ferait"], a: 1, why: "Espérer que → indicatif." },
      { q: "Bien qu'elle ___ fatiguée, elle continue.", options: ["est", "soit", "sera"], a: 1, why: "Bien que → subjonctif." },
    ],
  },
  {
    id: "conditionnel-si",
    emoji: "🔀",
    title: "Le conditionnel et les phrases avec « si »",
    level: "B1–B2",
    intro: "Le conditionnel sert à être poli, à imaginer, et à donner une information non confirmée.",
    blocks: [
      { h: "Formation", rules: [
        "Radical du futur + terminaisons de l'imparfait : je **parlerais**, nous **ferions**, ils **seraient**.",
      ] },
      { h: "Les trois usages", rules: [
        "Politesse : Je **voudrais** un renseignement. **Pourriez**-vous m'aider ?",
        "Hypothèse ou rêve : À ta place, je **partirais**.",
        "Information non confirmée (presse) : Le ministre **serait** sur le point de démissionner.",
      ] },
      { h: "Les phrases avec si", rules: [
        "Si + présent → futur : Si tu viens, on **ira** au cinéma.",
        "Si + imparfait → conditionnel : Si j'**avais** le temps, je **voyagerais**.",
        "Jamais de futur ni de conditionnel juste après « si » de condition.",
      ] },
    ],
    examples: [
      ["Si j'étais toi, j'accepterais cette offre.", "If I were you, I would accept this offer."],
      ["Selon la presse, l'accord serait signé demain.", "According to the press, the deal is reportedly being signed tomorrow."],
    ],
    tip: "« Si j'aurais » est une faute très courante : après si, utilise l'imparfait (si j'avais).",
    quiz: [
      { q: "Si j'___ riche, j'achèterais une maison.", options: ["aurais été", "étais", "serais"], a: 1, why: "Si + imparfait → conditionnel." },
      { q: "___-vous me passer le sel ?", options: ["Pouvez", "Pourriez", "Pourrez"], a: 1, why: "Politesse → conditionnel." },
      { q: "Si tu travailles, tu ___.", options: ["réussiras", "réussirais", "réussisses"], a: 0, why: "Si + présent → futur." },
    ],
  },
  {
    id: "connecteurs",
    emoji: "🧩",
    title: "Organiser ses idées avec les connecteurs",
    level: "B2–C1",
    intro: "Les connecteurs montrent la logique de ton texte. Ils sont essentiels à l'écrit, notamment pour les dissertations et les examens.",
    blocks: [
      { h: "Ajouter une idée", rules: ["de plus, en outre, par ailleurs, de surcroît (soutenu)"] },
      { h: "Opposer", rules: [
        "cependant, néanmoins, toutefois, pourtant",
        "**en revanche** : compare deux choses (Paris est cher ; en revanche, Lyon est abordable).",
        "**or** : introduit un élément qui change le raisonnement (Il voulait partir. Or, le train était annulé.)",
      ] },
      { h: "Concéder", rules: [
        "certes… mais : Certes, c'est difficile, mais c'est possible.",
        "bien que / quoique + subjonctif ; malgré + nom.",
      ] },
      { h: "Cause et conséquence", rules: [
        "Cause : puisque, étant donné que, dans la mesure où, vu que.",
        "Conséquence : par conséquent, donc, de ce fait, c'est pourquoi, si bien que.",
      ] },
      { h: "Conclure", rules: ["en somme, en définitive, en conclusion, dans l'ensemble"] },
    ],
    examples: [
      ["Le projet est ambitieux ; néanmoins, il reste réaliste.", "The project is ambitious; nevertheless, it remains realistic."],
      ["Étant donné que le budget est limité, il faudra faire des choix.", "Given that the budget is limited, choices will have to be made."],
    ],
    tip: "Malgré + nom (malgré la pluie), jamais « malgré que » à l'écrit soigné : préfère « bien que ».",
    quiz: [
      { q: "Pour comparer deux éléments opposés, on utilise…", options: ["en outre", "en revanche", "par conséquent"], a: 1, why: "En revanche = on the other hand." },
      { q: "___ la pluie, nous sommes sortis.", options: ["Bien que", "Malgré", "Puisque"], a: 1, why: "Malgré + nom." },
      { q: "Il n'a pas révisé ; ___, il a échoué.", options: ["par conséquent", "cependant", "certes"], a: 0, why: "Conséquence." },
    ],
  },
  {
    id: "y-en",
    emoji: "📍",
    title: "Les pronoms « y » et « en »",
    level: "B1–B2",
    intro: "Ces deux petits pronoms évitent les répétitions. Ils se placent avant le verbe.",
    blocks: [
      { h: "EN remplace « de + quelque chose » ou une quantité", rules: [
        "Tu veux du café ? Oui, j'**en** veux.",
        "Combien de frères as-tu ? J'**en** ai deux.",
        "Tu parles de ton projet ? Oui, j'**en** parle souvent.",
      ] },
      { h: "Y remplace « à + chose » ou un lieu", rules: [
        "Tu penses à ton examen ? Oui, j'**y** pense.",
        "Tu vas à Lisbonne ? Oui, j'**y** vais demain.",
      ] },
      { h: "Pour les personnes, on garde la préposition", rules: [
        "Je pense à ma sœur → je pense **à elle** (pas « j'y pense »).",
        "Il parle de ses amis → il parle **d'eux**.",
      ] },
      { h: "Expressions figées", rules: ["il y a, ça y est, s'en aller, en avoir marre, s'en sortir, y compris"] },
    ],
    examples: [
      ["Ce problème ? J'y réfléchis depuis hier.", "This problem? I've been thinking about it since yesterday."],
      ["Des idées, il en a beaucoup.", "Ideas? He has a lot of them."],
    ],
    tip: "À l'impératif affirmatif, on ajoute un s pour la liaison : Vas-y ! Manges-en !",
    quiz: [
      { q: "Tu as besoin de ce livre ? Oui, j'___ ai besoin.", options: ["y", "en", "le"], a: 1, why: "Avoir besoin DE → en." },
      { q: "Tu réponds à ce mail ? Oui, j'___ réponds.", options: ["y", "en", "lui"], a: 0, why: "Répondre À + chose → y." },
      { q: "Tu penses à Paul ? Oui, je pense ___.", options: ["y", "à lui", "en"], a: 1, why: "Personne → à lui." },
    ],
  },
  {
    id: "relatifs",
    emoji: "🔗",
    title: "Les pronoms relatifs : qui, que, dont, où",
    level: "B2",
    intro: "Les pronoms relatifs relient deux phrases et évitent de répéter un nom.",
    blocks: [
      { h: "Les quatre principaux", rules: [
        "**qui** = sujet : L'homme **qui** parle est mon professeur.",
        "**que** = COD : Le livre **que** je lis est passionnant.",
        "**dont** = remplace « de + … » : Le livre **dont** je parle (parler de). Le projet **dont** je suis fier (fier de).",
        "**où** = lieu ou temps : La ville **où** je suis né. Le jour **où** on s'est rencontrés.",
      ] },
      { h: "Après une préposition : lequel, laquelle…", rules: [
        "La raison **pour laquelle** je suis venu.",
        "Le stylo **avec lequel** j'écris.",
        "à + lequel = **auquel**, de + lequel = **duquel** : Le problème **auquel** je pense.",
        "Pour une personne, on peut dire « à qui » : La personne **à qui** j'ai parlé.",
      ] },
    ],
    examples: [
      ["C'est une question dont on parle beaucoup.", "It's an issue people talk about a lot."],
      ["Je me souviens du jour où tout a changé.", "I remember the day when everything changed."],
    ],
    tip: "Pour choisir, regarde le verbe : parler DE, avoir besoin DE, se souvenir DE → dont.",
    quiz: [
      { q: "C'est l'outil ___ j'ai besoin.", options: ["que", "dont", "où"], a: 1, why: "Avoir besoin DE → dont." },
      { q: "La ville ___ j'habite est petite.", options: ["où", "que", "dont"], a: 0, why: "Lieu → où." },
      { q: "Voici la raison pour ___ il est parti.", options: ["quoi", "lequel", "laquelle"], a: 2, why: "Raison est féminin → laquelle." },
    ],
  },
  {
    id: "negation",
    emoji: "🚫",
    title: "La négation soutenue et le « ne » explétif",
    level: "C1",
    intro: "Au-delà de « ne… pas », le français soutenu dispose de nombreuses négations, et d'un « ne » qui n'est pas négatif du tout.",
    blocks: [
      { h: "Négations à connaître", rules: [
        "ne… plus (no longer), ne… jamais (never), ne… rien, ne… personne",
        "**ne… guère** : presque pas. Il n'a guère dormi.",
        "**ne… nullement / aucunement** : absolument pas.",
        "**ne… que** : seulement (ce n'est pas une négation !) : Je n'ai que dix euros.",
      ] },
      { h: "« ne » seul (registre soutenu)", rules: [
        "Avec cesser, oser, pouvoir, savoir : Je **n'ose** le dire. Je **ne saurais** répondre.",
      ] },
      { h: "Le « ne » explétif (sans valeur négative)", rules: [
        "Après avoir peur que, craindre que : J'ai peur qu'il **ne** pleuve. (= j'ai peur qu'il pleuve)",
        "Après avant que, à moins que : Pars avant qu'il **ne** soit trop tard.",
        "Après une comparaison : C'est plus difficile que je **ne** le pensais.",
        "Il est facultatif, mais il marque un registre soigné.",
      ] },
    ],
    examples: [
      ["Je ne saurais vous dire à quelle heure il arrive.", "I couldn't tell you what time he's arriving."],
      ["Partons avant qu'il ne fasse nuit.", "Let's leave before it gets dark."],
    ],
    tip: "À l'oral, on supprime souvent le « ne » (j'sais pas), mais jamais à l'écrit soutenu.",
    quiz: [
      { q: "« Il n'a guère mangé » signifie…", options: ["Il a beaucoup mangé", "Il n'a presque pas mangé", "Il n'a jamais mangé"], a: 1, why: "Ne… guère = presque pas." },
      { q: "« Je n'ai que deux heures » signifie…", options: ["J'ai seulement deux heures", "Je n'ai pas deux heures", "J'ai plus de deux heures"], a: 0, why: "Ne… que = seulement." },
      { q: "Dans « J'ai peur qu'il ne vienne », la personne a peur…", options: ["qu'il vienne", "qu'il ne vienne pas", "de venir"], a: 0, why: "« ne » explétif : aucune valeur négative." },
    ],
  },
];
