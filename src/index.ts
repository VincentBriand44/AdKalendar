/**
 * AdKalendar : filtres supplémentaires pour l'agenda d'ADKami.
 *
 * L'agenda est rendu par SolidJS : les nœuds peuvent être recréés à tout
 * moment et l'état de suivi (vu, en pause…) n'est connu qu'après hydratation.
 * On ne touche donc pas au style des cartes : on pose des attributs sur <html>
 * et une feuille de style fait le masquage. Seuls les OAV/spéciaux, qui ne se
 * distinguent que par leur texte, sont marqués un par un.
 *
 * Les noms de classes CSS Modules (`_card_1sbpp_2`…) contiennent un hash qui
 * change à chaque build du site : on les cible par préfixe (`[class*="_card_"]`).
 */

type Filter = { id: string; label: string; title: string };

const FILTERS: Filter[] = [
	{
		id: "nopaused",
		label: "Cacher pause",
		title: "Cacher les animes en pause",
	},
	{
		id: "nowatched",
		label: "Cacher vus",
		title: "Cacher les épisodes déjà vus",
	},
	{ id: "nospecial", label: "Cacher OAV", title: "Cacher les OAV et spéciaux" },
];

const GROUP_ID = "adkalendar-filters";
const SPECIAL_ATTR = "data-adk-special";

// Vue « Grand » : cartes CSS Modules ; vue « Compact » : ancien balisage.
const LARGE = '.agenda-list [class*="_card_"]';
const COMPACT = ".agenda-list .episode";

/*
 * En vue « Grand », le site ne pose `_paused_`/`_seen_` que sur les épisodes
 * déjà sortis. On s'appuie donc aussi sur le bouton de suivi de la carte, qui
 * reflète toujours l'état : `bg-watch-5` = en pause, `vue` = épisode vu.
 */
const STYLE = `
html[data-adk-nopaused] :is(${LARGE}:is([class*="_paused_"], :has(.look.bg-watch-5)), ${COMPACT}.pause),
html[data-adk-nowatched] :is(${LARGE}:is([class*="_seen_"], :has(.look.vue)), ${COMPACT}.vu),
html[data-adk-nospecial] :is(${LARGE}, ${COMPACT})[${SPECIAL_ATTR}] {
	display: none !important;
}
`;

const isOn = (id: string) => localStorage.getItem(id) === "true";

const apply = (id: string, on: boolean) => {
	document.documentElement.toggleAttribute(`data-adk-${id}`, on);
};

/** Marque les OAV/spéciaux : tout ce qui n'est pas un « Episode ». */
const markSpecials = () => {
	for (const card of document.querySelectorAll<HTMLElement>(LARGE)) {
		// Code court affiché sur la carte : « E10 S2 vf », « OAV 1 »…
		const code = card.querySelector('[class*="_name_"] b')?.textContent ?? "";
		card.toggleAttribute(SPECIAL_ATTR, !/^E\d/.test(code.trim()));
	}
	for (const card of document.querySelectorAll<HTMLElement>(COMPACT)) {
		// Libellé complet : « Episode 10 vf », « OAV 1 »…
		const label = card.querySelector(".epis")?.textContent ?? "";
		card.toggleAttribute(SPECIAL_ATTR, !/^Episode\b/.test(label.trim()));
	}
};

/** Ajoute le groupe de filtres à côté du choix de langue, s'il n'y est pas. */
const ensureControls = () => {
	if (document.getElementById(GROUP_ID)) return;

	const anchor = document
		.querySelector('input[name="agenda-version"]')
		?.closest<HTMLElement>('[role="radiogroup"]');
	if (!anchor) return;

	const group = document.createElement("div");
	group.id = GROUP_ID;
	// Reprend la classe « segments » du site (hash inclus) pour hériter du style.
	group.className = anchor.className;
	group.setAttribute("role", "group");
	group.setAttribute("aria-label", "Cacher");

	for (const filter of FILTERS) {
		const label = document.createElement("label");
		const input = document.createElement("input");

		label.title = filter.title;
		input.type = "checkbox";
		input.checked = isOn(filter.id);
		input.addEventListener("change", () => {
			localStorage.setItem(filter.id, String(input.checked));
			apply(filter.id, input.checked);
		});

		label.append(input, filter.label);
		group.append(label);
	}

	anchor.after(group);
};

let scheduled = false;
const refresh = () => {
	if (scheduled) return;
	scheduled = true;
	requestAnimationFrame(() => {
		scheduled = false;
		ensureControls();
		markSpecials();
	});
};

/**
 * Attend la fin de l'hydratation SolidJS : modifier le DOM avant peut casser
 * le rendu du site. Abandonne l'attente après 5 s au cas où.
 */
const hydrated = () =>
	new Promise<void>((resolve) => {
		const start = Date.now();
		const check = () => {
			const hy = (window as { _$HY?: { done?: boolean } })._$HY;
			if (!hy || hy.done || Date.now() - start > 5000) resolve();
			else setTimeout(check, 50);
		};
		check();
	});

(async () => {
	// Ancien filtre « Cacher VF », désormais natif sur ADKami.
	localStorage.removeItem("novf");

	for (const filter of FILTERS) apply(filter.id, isOn(filter.id));

	const style = document.createElement("style");
	style.textContent = STYLE;
	document.head.append(style);

	await hydrated();
	refresh();

	// Changement de vue, de semaine, de jour… : le site re-rend l'agenda.
	new MutationObserver(refresh).observe(document.body, {
		childList: true,
		subtree: true,
		characterData: true,
	});
})();
