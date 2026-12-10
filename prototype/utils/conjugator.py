"""
Lightweight French verb conjugator.
Covers 6 tenses x 6 persons for:
- regular -er / -ir / -re verbs (via rule-based stems/endings)
- a curated list of common irregular verbs (hand-coded tables)

No external API / no internet required. 100% offline & free.
"""

PERSONS = ["je", "tu", "il/elle/on", "nous", "vous", "ils/elles"]
TENSES = [
    "présent",
    "imparfait",
    "futur simple",
    "conditionnel présent",
    "subjonctif présent",
    "passé composé",
]

# ---------------------------------------------------------------------------
# Regular conjugation rules
# ---------------------------------------------------------------------------

_ENDINGS = {
    "er": {
        "présent": ["e", "es", "e", "ons", "ez", "ent"],
        "imparfait": ["ais", "ais", "ait", "ions", "iez", "aient"],
        "futur simple": ["ai", "as", "a", "ons", "ez", "ont"],
        "conditionnel présent": ["ais", "ais", "ait", "ions", "iez", "aient"],
        "subjonctif présent": ["e", "es", "e", "ions", "iez", "ent"],
    },
    "ir": {
        "présent": ["is", "is", "it", "issons", "issez", "issent"],
        "imparfait": ["issais", "issais", "issait", "issions", "issiez", "issaient"],
        "futur simple": ["ai", "as", "a", "ons", "ez", "ont"],
        "conditionnel présent": ["ais", "ais", "ait", "ions", "iez", "aient"],
        "subjonctif présent": ["isse", "isses", "isse", "issions", "issiez", "issent"],
    },
    "re": {
        "présent": ["s", "s", "", "ons", "ez", "ent"],
        "imparfait": ["ais", "ais", "ait", "ions", "iez", "aient"],
        "futur simple": ["ai", "as", "a", "ons", "ez", "ont"],
        "conditionnel présent": ["ais", "ais", "ait", "ions", "iez", "aient"],
        "subjonctif présent": ["e", "es", "e", "ions", "iez", "ent"],
    },
}

_PARTICIPLE_ENDING = {"er": "é", "ir": "i", "re": "u"}

# Verbs conjugated with être in passé composé (Maison d'être + a few others)
_ETRE_VERBS = {
    "aller", "venir", "arriver", "partir", "entrer", "sortir", "monter",
    "descendre", "naître", "mourir", "rester", "tomber", "retourner",
    "passer", "devenir", "revenir",
}


def _regular_stem(infinitive: str, group: str) -> str:
    return infinitive[: -len(group)]


def conjugate_regular(infinitive: str, group: str, tense: str):
    """Return list of 6 forms (one per person) for a regular verb."""
    stem = _regular_stem(infinitive, group)
    if tense == "passé composé":
        aux = "être" if infinitive in _ETRE_VERBS else "avoir"
        participle = stem + _PARTICIPLE_ENDING[group]
        aux_forms = IRREGULAR_VERBS[aux]["présent"]
        return [f"{aux_forms[i]} {participle}" for i in range(6)]

    if tense == "futur simple" or tense == "conditionnel présent":
        base = infinitive if group != "re" else infinitive[:-1]
        endings = _ENDINGS[group][tense]
        return [base + e for e in endings]

    endings = _ENDINGS[group][tense]
    return [stem + e for e in endings]


# ---------------------------------------------------------------------------
# Irregular verbs (hand-coded full paradigms for the 6 tenses)
# passé composé stored as (auxiliary, participle); agreement not applied.
# ---------------------------------------------------------------------------

IRREGULAR_VERBS = {
    "être": {
        "présent": ["suis", "es", "est", "sommes", "êtes", "sont"],
        "imparfait": ["étais", "étais", "était", "étions", "étiez", "étaient"],
        "futur simple": ["serai", "seras", "sera", "serons", "serez", "seront"],
        "conditionnel présent": ["serais", "serais", "serait", "serions", "seriez", "seraient"],
        "subjonctif présent": ["sois", "sois", "soit", "soyons", "soyez", "soient"],
        "passé composé": ("avoir", "été"),
    },
    "avoir": {
        "présent": ["ai", "as", "a", "avons", "avez", "ont"],
        "imparfait": ["avais", "avais", "avait", "avions", "aviez", "avaient"],
        "futur simple": ["aurai", "auras", "aura", "aurons", "aurez", "auront"],
        "conditionnel présent": ["aurais", "aurais", "aurait", "aurions", "auriez", "auraient"],
        "subjonctif présent": ["aie", "aies", "ait", "ayons", "ayez", "aient"],
        "passé composé": ("avoir", "eu"),
    },
    "aller": {
        "présent": ["vais", "vas", "va", "allons", "allez", "vont"],
        "imparfait": ["allais", "allais", "allait", "allions", "alliez", "allaient"],
        "futur simple": ["irai", "iras", "ira", "irons", "irez", "iront"],
        "conditionnel présent": ["irais", "irais", "irait", "irions", "iriez", "iraient"],
        "subjonctif présent": ["aille", "ailles", "aille", "allions", "alliez", "aillent"],
        "passé composé": ("être", "allé(e)"),
    },
    "faire": {
        "présent": ["fais", "fais", "fait", "faisons", "faites", "font"],
        "imparfait": ["faisais", "faisais", "faisait", "faisions", "faisiez", "faisaient"],
        "futur simple": ["ferai", "feras", "fera", "ferons", "ferez", "feront"],
        "conditionnel présent": ["ferais", "ferais", "ferait", "ferions", "feriez", "feraient"],
        "subjonctif présent": ["fasse", "fasses", "fasse", "fassions", "fassiez", "fassent"],
        "passé composé": ("avoir", "fait"),
    },
    "pouvoir": {
        "présent": ["peux", "peux", "peut", "pouvons", "pouvez", "peuvent"],
        "imparfait": ["pouvais", "pouvais", "pouvait", "pouvions", "pouviez", "pouvaient"],
        "futur simple": ["pourrai", "pourras", "pourra", "pourrons", "pourrez", "pourront"],
        "conditionnel présent": ["pourrais", "pourrais", "pourrait", "pourrions", "pourriez", "pourraient"],
        "subjonctif présent": ["puisse", "puisses", "puisse", "puissions", "puissiez", "puissent"],
        "passé composé": ("avoir", "pu"),
    },
    "vouloir": {
        "présent": ["veux", "veux", "veut", "voulons", "voulez", "veulent"],
        "imparfait": ["voulais", "voulais", "voulait", "voulions", "vouliez", "voulaient"],
        "futur simple": ["voudrai", "voudras", "voudra", "voudrons", "voudrez", "voudront"],
        "conditionnel présent": ["voudrais", "voudrais", "voudrait", "voudrions", "voudriez", "voudraient"],
        "subjonctif présent": ["veuille", "veuilles", "veuille", "voulions", "vouliez", "veuillent"],
        "passé composé": ("avoir", "voulu"),
    },
    "devoir": {
        "présent": ["dois", "dois", "doit", "devons", "devez", "doivent"],
        "imparfait": ["devais", "devais", "devait", "devions", "deviez", "devaient"],
        "futur simple": ["devrai", "devras", "devra", "devrons", "devrez", "devront"],
        "conditionnel présent": ["devrais", "devrais", "devrait", "devrions", "devriez", "devraient"],
        "subjonctif présent": ["doive", "doives", "doive", "devions", "deviez", "doivent"],
        "passé composé": ("avoir", "dû"),
    },
    "savoir": {
        "présent": ["sais", "sais", "sait", "savons", "savez", "savent"],
        "imparfait": ["savais", "savais", "savait", "savions", "saviez", "savaient"],
        "futur simple": ["saurai", "sauras", "saura", "saurons", "saurez", "sauront"],
        "conditionnel présent": ["saurais", "saurais", "saurait", "saurions", "sauriez", "sauraient"],
        "subjonctif présent": ["sache", "saches", "sache", "sachions", "sachiez", "sachent"],
        "passé composé": ("avoir", "su"),
    },
    "venir": {
        "présent": ["viens", "viens", "vient", "venons", "venez", "viennent"],
        "imparfait": ["venais", "venais", "venait", "venions", "veniez", "venaient"],
        "futur simple": ["viendrai", "viendras", "viendra", "viendrons", "viendrez", "viendront"],
        "conditionnel présent": ["viendrais", "viendrais", "viendrait", "viendrions", "viendriez", "viendraient"],
        "subjonctif présent": ["vienne", "viennes", "vienne", "venions", "veniez", "viennent"],
        "passé composé": ("être", "venu(e)"),
    },
    "tenir": {
        "présent": ["tiens", "tiens", "tient", "tenons", "tenez", "tiennent"],
        "imparfait": ["tenais", "tenais", "tenait", "tenions", "teniez", "tenaient"],
        "futur simple": ["tiendrai", "tiendras", "tiendra", "tiendrons", "tiendrez", "tiendront"],
        "conditionnel présent": ["tiendrais", "tiendrais", "tiendrait", "tiendrions", "tiendriez", "tiendraient"],
        "subjonctif présent": ["tienne", "tiennes", "tienne", "tenions", "teniez", "tiennent"],
        "passé composé": ("avoir", "tenu"),
    },
    "prendre": {
        "présent": ["prends", "prends", "prend", "prenons", "prenez", "prennent"],
        "imparfait": ["prenais", "prenais", "prenait", "prenions", "preniez", "prenaient"],
        "futur simple": ["prendrai", "prendras", "prendra", "prendrons", "prendrez", "prendront"],
        "conditionnel présent": ["prendrais", "prendrais", "prendrait", "prendrions", "prendriez", "prendraient"],
        "subjonctif présent": ["prenne", "prennes", "prenne", "prenions", "preniez", "prennent"],
        "passé composé": ("avoir", "pris"),
    },
    "comprendre": {
        "présent": ["comprends", "comprends", "comprend", "comprenons", "comprenez", "comprennent"],
        "imparfait": ["comprenais", "comprenais", "comprenait", "comprenions", "compreniez", "comprenaient"],
        "futur simple": ["comprendrai", "comprendras", "comprendra", "comprendrons", "comprendrez", "comprendront"],
        "conditionnel présent": ["comprendrais", "comprendrais", "comprendrait", "comprendrions", "comprendriez", "comprendraient"],
        "subjonctif présent": ["comprenne", "comprennes", "comprenne", "comprenions", "compreniez", "comprennent"],
        "passé composé": ("avoir", "compris"),
    },
    "mettre": {
        "présent": ["mets", "mets", "met", "mettons", "mettez", "mettent"],
        "imparfait": ["mettais", "mettais", "mettait", "mettions", "mettiez", "mettaient"],
        "futur simple": ["mettrai", "mettras", "mettra", "mettrons", "mettrez", "mettront"],
        "conditionnel présent": ["mettrais", "mettrais", "mettrait", "mettrions", "mettriez", "mettraient"],
        "subjonctif présent": ["mette", "mettes", "mette", "mettions", "mettiez", "mettent"],
        "passé composé": ("avoir", "mis"),
    },
    "dire": {
        "présent": ["dis", "dis", "dit", "disons", "dites", "disent"],
        "imparfait": ["disais", "disais", "disait", "disions", "disiez", "disaient"],
        "futur simple": ["dirai", "diras", "dira", "dirons", "direz", "diront"],
        "conditionnel présent": ["dirais", "dirais", "dirait", "dirions", "diriez", "diraient"],
        "subjonctif présent": ["dise", "dises", "dise", "disions", "disiez", "disent"],
        "passé composé": ("avoir", "dit"),
    },
    "lire": {
        "présent": ["lis", "lis", "lit", "lisons", "lisez", "lisent"],
        "imparfait": ["lisais", "lisais", "lisait", "lisions", "lisiez", "lisaient"],
        "futur simple": ["lirai", "liras", "lira", "lirons", "lirez", "liront"],
        "conditionnel présent": ["lirais", "lirais", "lirait", "lirions", "liriez", "liraient"],
        "subjonctif présent": ["lise", "lises", "lise", "lisions", "lisiez", "lisent"],
        "passé composé": ("avoir", "lu"),
    },
    "écrire": {
        "présent": ["écris", "écris", "écrit", "écrivons", "écrivez", "écrivent"],
        "imparfait": ["écrivais", "écrivais", "écrivait", "écrivions", "écriviez", "écrivaient"],
        "futur simple": ["écrirai", "écriras", "écrira", "écrirons", "écrirez", "écriront"],
        "conditionnel présent": ["écrirais", "écrirais", "écrirait", "écririons", "écririez", "écriraient"],
        "subjonctif présent": ["écrive", "écrives", "écrive", "écrivions", "écriviez", "écrivent"],
        "passé composé": ("avoir", "écrit"),
    },
    "voir": {
        "présent": ["vois", "vois", "voit", "voyons", "voyez", "voient"],
        "imparfait": ["voyais", "voyais", "voyait", "voyions", "voyiez", "voyaient"],
        "futur simple": ["verrai", "verras", "verra", "verrons", "verrez", "verront"],
        "conditionnel présent": ["verrais", "verrais", "verrait", "verrions", "verriez", "verraient"],
        "subjonctif présent": ["voie", "voies", "voie", "voyions", "voyiez", "voient"],
        "passé composé": ("avoir", "vu"),
    },
    "croire": {
        "présent": ["crois", "crois", "croit", "croyons", "croyez", "croient"],
        "imparfait": ["croyais", "croyais", "croyait", "croyions", "croyiez", "croyaient"],
        "futur simple": ["croirai", "croiras", "croira", "croirons", "croirez", "croiront"],
        "conditionnel présent": ["croirais", "croirais", "croirait", "croirions", "croiriez", "croiraient"],
        "subjonctif présent": ["croie", "croies", "croie", "croyions", "croyiez", "croient"],
        "passé composé": ("avoir", "cru"),
    },
    "boire": {
        "présent": ["bois", "bois", "boit", "buvons", "buvez", "boivent"],
        "imparfait": ["buvais", "buvais", "buvait", "buvions", "buviez", "buvaient"],
        "futur simple": ["boirai", "boiras", "boira", "boirons", "boirez", "boiront"],
        "conditionnel présent": ["boirais", "boirais", "boirait", "boirions", "boiriez", "boiraient"],
        "subjonctif présent": ["boive", "boives", "boive", "buvions", "buviez", "boivent"],
        "passé composé": ("avoir", "bu"),
    },
    "connaître": {
        "présent": ["connais", "connais", "connaît", "connaissons", "connaissez", "connaissent"],
        "imparfait": ["connaissais", "connaissais", "connaissait", "connaissions", "connaissiez", "connaissaient"],
        "futur simple": ["connaîtrai", "connaîtras", "connaîtra", "connaîtrons", "connaîtrez", "connaîtront"],
        "conditionnel présent": ["connaîtrais", "connaîtrais", "connaîtrait", "connaîtrions", "connaîtriez", "connaîtraient"],
        "subjonctif présent": ["connaisse", "connaisses", "connaisse", "connaissions", "connaissiez", "connaissent"],
        "passé composé": ("avoir", "connu"),
    },
    "atteindre": {
        "présent": ["atteins", "atteins", "atteint", "atteignons", "atteignez", "atteignent"],
        "imparfait": ["atteignais", "atteignais", "atteignait", "atteignions", "atteigniez", "atteignaient"],
        "futur simple": ["atteindrai", "atteindras", "atteindra", "atteindrons", "atteindrez", "atteindront"],
        "conditionnel présent": ["atteindrais", "atteindrais", "atteindrait", "atteindrions", "atteindriez", "atteindraient"],
        "subjonctif présent": ["atteigne", "atteignes", "atteigne", "atteignions", "atteigniez", "atteignent"],
        "passé composé": ("avoir", "atteint"),
    },
    "craindre": {
        "présent": ["crains", "crains", "craint", "craignons", "craignez", "craignent"],
        "imparfait": ["craignais", "craignais", "craignait", "craignions", "craigniez", "craignaient"],
        "futur simple": ["craindrai", "craindras", "craindra", "craindrons", "craindrez", "craindront"],
        "conditionnel présent": ["craindrais", "craindrais", "craindrait", "craindrions", "craindriez", "craindraient"],
        "subjonctif présent": ["craigne", "craignes", "craigne", "craignions", "craigniez", "craignent"],
        "passé composé": ("avoir", "craint"),
    },
    "ouvrir": {
        "présent": ["ouvre", "ouvres", "ouvre", "ouvrons", "ouvrez", "ouvrent"],
        "imparfait": ["ouvrais", "ouvrais", "ouvrait", "ouvrions", "ouvriez", "ouvraient"],
        "futur simple": ["ouvrirai", "ouvriras", "ouvrira", "ouvrirons", "ouvrirez", "ouvriront"],
        "conditionnel présent": ["ouvrirais", "ouvrirais", "ouvrirait", "ouvririons", "ouvririez", "ouvriraient"],
        "subjonctif présent": ["ouvre", "ouvres", "ouvre", "ouvrions", "ouvriez", "ouvrent"],
        "passé composé": ("avoir", "ouvert"),
    },
    "sortir": {
        "présent": ["sors", "sors", "sort", "sortons", "sortez", "sortent"],
        "imparfait": ["sortais", "sortais", "sortait", "sortions", "sortiez", "sortaient"],
        "futur simple": ["sortirai", "sortiras", "sortira", "sortirons", "sortirez", "sortiront"],
        "conditionnel présent": ["sortirais", "sortirais", "sortirait", "sortirions", "sortiriez", "sortiraient"],
        "subjonctif présent": ["sorte", "sortes", "sorte", "sortions", "sortiez", "sortent"],
        "passé composé": ("être", "sorti(e)"),
    },
    "partir": {
        "présent": ["pars", "pars", "part", "partons", "partez", "partent"],
        "imparfait": ["partais", "partais", "partait", "partions", "partiez", "partaient"],
        "futur simple": ["partirai", "partiras", "partira", "partirons", "partirez", "partiront"],
        "conditionnel présent": ["partirais", "partirais", "partirait", "partirions", "partiriez", "partiraient"],
        "subjonctif présent": ["parte", "partes", "parte", "partions", "partiez", "partent"],
        "passé composé": ("être", "parti(e)"),
    },
    "suivre": {
        "présent": ["suis", "suis", "suit", "suivons", "suivez", "suivent"],
        "imparfait": ["suivais", "suivais", "suivait", "suivions", "suiviez", "suivaient"],
        "futur simple": ["suivrai", "suivras", "suivra", "suivrons", "suivrez", "suivront"],
        "conditionnel présent": ["suivrais", "suivrais", "suivrait", "suivrions", "suivriez", "suivraient"],
        "subjonctif présent": ["suive", "suives", "suive", "suivions", "suiviez", "suivent"],
        "passé composé": ("avoir", "suivi"),
    },
    "vivre": {
        "présent": ["vis", "vis", "vit", "vivons", "vivez", "vivent"],
        "imparfait": ["vivais", "vivais", "vivait", "vivions", "viviez", "vivaient"],
        "futur simple": ["vivrai", "vivras", "vivra", "vivrons", "vivrez", "vivront"],
        "conditionnel présent": ["vivrais", "vivrais", "vivrait", "vivrions", "vivriez", "vivraient"],
        "subjonctif présent": ["vive", "vives", "vive", "vivions", "viviez", "vivent"],
        "passé composé": ("avoir", "vécu"),
    },
    "conduire": {
        "présent": ["conduis", "conduis", "conduit", "conduisons", "conduisez", "conduisent"],
        "imparfait": ["conduisais", "conduisais", "conduisait", "conduisions", "conduisiez", "conduisaient"],
        "futur simple": ["conduirai", "conduiras", "conduira", "conduirons", "conduirez", "conduiront"],
        "conditionnel présent": ["conduirais", "conduirais", "conduirait", "conduirions", "conduiriez", "conduiraient"],
        "subjonctif présent": ["conduise", "conduises", "conduise", "conduisions", "conduisiez", "conduisent"],
        "passé composé": ("avoir", "conduit"),
    },
    "résoudre": {
        "présent": ["résous", "résous", "résout", "résolvons", "résolvez", "résolvent"],
        "imparfait": ["résolvais", "résolvais", "résolvait", "résolvions", "résolviez", "résolvaient"],
        "futur simple": ["résoudrai", "résoudras", "résoudra", "résoudrons", "résoudrez", "résoudront"],
        "conditionnel présent": ["résoudrais", "résoudrais", "résoudrait", "résoudrions", "résoudriez", "résoudraient"],
        "subjonctif présent": ["résolve", "résolves", "résolve", "résolvions", "résolviez", "résolvent"],
        "passé composé": ("avoir", "résolu"),
    },
    "rejoindre": {
        "présent": ["rejoins", "rejoins", "rejoint", "rejoignons", "rejoignez", "rejoignent"],
        "imparfait": ["rejoignais", "rejoignais", "rejoignait", "rejoignions", "rejoigniez", "rejoignaient"],
        "futur simple": ["rejoindrai", "rejoindras", "rejoindra", "rejoindrons", "rejoindrez", "rejoindront"],
        "conditionnel présent": ["rejoindrais", "rejoindrais", "rejoindrait", "rejoindrions", "rejoindriez", "rejoindraient"],
        "subjonctif présent": ["rejoigne", "rejoignes", "rejoigne", "rejoignions", "rejoigniez", "rejoignent"],
        "passé composé": ("avoir", "rejoint"),
    },
}


def conjugate(verb: str, group: str, tense: str):
    """Unified conjugation entry point. Returns list of 6 forms."""
    if verb in IRREGULAR_VERBS:
        data = IRREGULAR_VERBS[verb]
        if tense == "passé composé":
            aux, participle = data["passé composé"]
            aux_forms = IRREGULAR_VERBS[aux]["présent"]
            return [f"{aux_forms[i]} {participle}" for i in range(6)]
        return data[tense]
    return conjugate_regular(verb, group, tense)
