/**
 * Cookie Away - CMP Registry + shared helpers
 * Loaded before content.js. Everything shared lives on window.CA.
 *
 * Each provider is data, resolved by resolveBanner() in this order:
 *   reject selector -> settings layer already open -> reject by label
 *   -> "allow selection" with nothing ticked -> open the settings (not on pay walls)
 *   -> accept (only if the user allows it)
 * - name: Display name
 * - banner: selector for the visible banner (or detect(root) for custom logic)
 * - checkGlobal (optional): true if the consent tool's script is on the page
 * - reject / accept: button selectors, strongest first
 * - settings: { open, layer, reject, save } selectors for the "Manage options" route
 *   (firstLayer: true when the layer can be the first thing shown, so handle it before the provider's reject;
 *   offButtons: the "Off" half of on/off button pairs whose category is still on, for switches that aren't inputs)
 * - skip (optional): buttons never to click, e.g. Sourcepoint's paid "reject" routes
 */

(() => {
    if (window.CA) return; // Guard against double injection

    // --- Keywords -----------------------------------------------------------
    // Matched as whole words/phrases (see matchIndex), so short words like
    // "no", "ok" or "ja" don't match inside "cookies", "know" or "jahr".

    // "Do Not Sell" (US). Usually opens a form with an opt-out checkbox and Save.
    const CCPA_OPT_OUT = ['do not sell or share my personal information', 'do not sell my personal information', 'do not sell or share my info', 'do not sell or share'];

    // Refuse non-essential cookies. Ordered roughly strongest first.
    const REJECT = [
        // English
        'reject all', 'reject', 'decline all', 'decline', 'deny all', 'deny', 'refuse all', 'refuse',
        'only necessary', 'necessary only', 'essential only', 'only essential', 'necessary cookies only',
        'use necessary cookies only', 'continue without accepting', 'i do not agree', 'disagree',
        'refuse non-essential cookies', 'no thanks', 'no, thanks',
        // US opt-out (CCPA): opens an opt-out form, completed by completeOptOut()
        ...CCPA_OPT_OUT, 'nein danke', 'non merci', 'nee bedankt', 'nei takk', 'nej tak',
        // "Legitimate interest" objections in TCF settings screens
        'object all', 'object to all', 'alle widersprechen', 'widersprechen', "s'opposer à tout", 'oponerse a todo',
        'opporsi a tutto', 'opponiti a tutto', 'invänd mot alla', 'bezwaar maken tegen alles',
        // German
        'alle ablehnen', 'ablehnen', 'verweigern', 'nur notwendige', 'nur essenzielle', 'nur erforderliche', 'weiter ohne einwilligung', 'ohne einwilligung fortfahren',
        // French
        'tout refuser', 'refuser', 'continuer sans accepter', 'je refuse',
        // Spanish
        'rechazar todo', 'rechazar', 'no aceptar', 'solo necesarias',
        // Italian
        'rifiuta tutto', 'rifiuta', 'non accettare', 'continua senza accettare', 'solo necessari',
        // Portuguese
        'rejeitar tudo', 'rejeitar', 'recusar',
        // Dutch
        'alles weigeren', 'weigeren', 'afwijzen', 'alleen noodzakelijke', 'doorgaan zonder te accepteren', 'zonder te accepteren',
        // Swedish
        'avvisa alla', 'avvisa', 'neka alla', 'neka', 'endast nödvändiga', 'bara nödvändiga', 'jag godkänner inte', 'fortsätt utan att godkänna', 'nej tack', 'tillåt endast nödvändiga', 'tillåt nödvändiga', 'endast nödvändiga cookies',
        // Danish / Norwegian
        'afvis alle', 'afvis', 'kun nødvendige', 'tillad kun nødvendige', 'tillad nødvendige', 'tillat kun nødvendige', 'avslå alle', 'avslå',
        // Finnish
        'hylkää kaikki', 'hylkää', 'vain välttämättömät',
        // Polish / Czech / Slovak
        'odrzuć wszystkie', 'odrzuć wszystko', 'odrzuć', 'tylko niezbędne', 'nie zgadzam się', 'odmawiam', 'odmów', 'kontynuuj bez akceptacji', 'odmítnout vše', 'odmítnout', 'odmietnuť',
        // Hungarian / Romanian
        'elutasítom', 'elutasít', 'refuză tot', 'refuză', 'resping',
        // Greek / Turkish
        'απόρριψη όλων', 'απόρριψη', 'tümünü reddet', 'reddet',
        // Japanese / Korean / Chinese
        'すべて拒否', '拒否', '모두 거부', '거부', '全部拒绝', '拒绝', '拒絕'
    ];

    // Agree to cookies. Used only when no reject option exists.
    const ACCEPT = [
        'accept all', 'accept', 'allow all', 'allow', 'agree', 'i agree', 'got it', 'ok', 'okay', 'i understand', 'confirm',
        'alle akzeptieren', 'akzeptieren', 'zustimmen', 'einverstanden',
        'tout accepter', 'accepter', "j'accepte",
        'aceptar todo', 'aceptar', 'acepto',
        'accetta tutto', 'accetta', 'accetto',
        'aceitar tudo', 'aceitar', 'concordo',
        'alles accepteren', 'accepteren', 'akkoord',
        'godkänn alla', 'godkänn', 'jag godkänner', 'acceptera alla', 'acceptera', 'tillåt alla', 'okej', 'jag förstår',
        'accepter alle', 'godta alle', 'godta', 'aksepter',
        'hyväksy kaikki', 'hyväksy',
        'zaakceptuj wszystkie', 'akceptuj wszystkie', 'zezwól na wszystkie', 'zgadzam się', 'zaakceptuj', 'akceptuję', 'akceptuj', 'zezwól', 'přijmout vše', 'přijmout', 'súhlasím',
        'elfogadom', 'elfogad', 'accept tot', 'acceptă',
        'αποδοχή', 'kabul et', 'kabul',
        'すべて同意', '同意', '모두 동의', '동의', '全部接受', '接受'
    ];

    // Close / dismiss without a choice. Lowest priority, only for short labels.
    const DISMISS = ['close', 'dismiss', 'schließen', 'fermer', 'cerrar', 'chiudi', 'stäng', 'sluiten', 'luk', 'lukk', 'sulje', 'zamknij', '×', '✕', 'x'];

    // Opens the detailed settings layer ("Manage options").
    const OPEN = [
        'manage options', 'more options', 'manage settings', 'manage preferences', 'manage cookies', 'manage choices',
        'cookie settings', 'privacy settings', 'customize', 'customise', 'settings', 'preferences', 'options', 'manage', 'configure',
        'optionen verwalten', 'weitere optionen', 'einstellungen', 'anpassen',
        'gérer les options', 'gérer mes choix', 'paramétrer', 'personnaliser', 'paramètres', "plus d'options",
        'gestionar opciones', 'más opciones', 'configurar', 'opciones', 'personalizar',
        'gestisci opzioni', 'più opzioni', 'personalizza', 'impostazioni',
        'gerenciar opções', 'configurações', 'opções',
        'opties beheren', 'instellingen', 'instellen', 'aanpassen',
        'fler alternativ', 'inställningar', 'hantera', 'anpassa',
        // Written as one word (auctionet.com)
        'cookieinställningar', 'cookieeinstellungen', 'cookieindstillinger', 'cookieinnstillinger', 'cookieinstellingen',
        'indstillinger', 'tilpas', 'innstillinger', 'administrer', 'asetukset', 'muokkaa',
        'więcej opcji', 'spersonalizuj', 'dostosuj', 'personalizuj', 'preferencje', 'zarządzaj', 'ustawienia', 'spravovat', 'nastavení'
    ];

    // Saves the choices in a settings layer. Strongest first.
    const SAVE = [
        'save & exit', 'save and exit', 'save & close', 'save and close', 'confirm choices', 'confirm my choices',
        'confirm selection', 'save my choices', 'save choices', 'save settings', 'save preferences', 'save selection',
        'accept selected', 'accept selection', 'allow selection', 'save', 'confirm',
        'auswahl speichern', 'auswahl bestätigen', 'einstellungen speichern', 'auswahl erlauben', 'speichern', 'bestätigen',
        'enregistrer et quitter', 'confirmer mes choix', 'enregistrer', 'confirmer', 'valider',
        'guardar y salir', 'guardar', 'confirmar', 'salva e esci', 'salva', 'conferma', 'guardar e sair', 'salvar',
        'keuze opslaan', 'opslaan', 'spara och avsluta', 'tillåt urval', 'tillåt valda', 'acceptera valda cookies', 'acceptera valda', 'godkänn valda', 'spara mina val', 'spara val', 'spara', 'bekräfta', 'gem', 'bekræft', 'tillad udvalgte', 'tillad valgte', 'tillat utvalgte', 'lagre', 'bekreft',
        'tallenna', 'vahvista', 'zezwól na wybór', 'zapisz wybór', 'zapisz ustawienia', 'zapisz preferencje', 'potwierdź wybór', 'akceptuj wybrane', 'zapisz', 'potwierdź', 'potvrdit', 'uložit'
    ];

    // Tab that reveals "legitimate interest" toggles in TCF settings screens.
    const LEGIT_INTEREST = [
        'legitimate interest', 'berechtigtes interesse', 'intérêt légitime', 'interés legítimo', 'legittimo interesse',
        'interesse legítimo', 'gerechtvaardigd belang', 'berättigat intresse', 'legitime interesser', 'oikeutettu etu', 'prawnie uzasadniony interes'
    ];

    // Radio-button settings ("Marketing / Functional / Required"): the option that keeps only what's needed.
    const MINIMAL = [
        'strictly necessary', 'required', 'necessary', 'essential', 'only necessary',
        'notwendig', 'erforderlich', 'essenziell', 'nécessaires', 'essentiels', 'necesarias', 'esenciales',
        'necessari', 'essenziali', 'noodzakelijk', 'nödvändiga', 'nödvändig', 'nødvendige', 'välttämättömät', 'niezbędne', 'wymagane'
    ];

    // Never click these on the first layer: they open settings, policies or other pages.
    const AVOID = [
        'settings', 'preferences', 'customize', 'customise', 'manage', 'options', 'more info', 'learn more', 'read more',
        'policy', 'privacy statement', 'details', 'show purposes', 'vendors', 'partners',
        'einstellungen', 'anpassen', 'mehr erfahren', 'datenschutzerklärung',
        'paramètres', 'personnaliser', 'en savoir plus',
        'configurar', 'configuración', 'más información', 'personalizar',
        'impostazioni', 'personalizza', 'scopri di più',
        'instellingen', 'aanpassen', 'meer informatie',
        'inställningar', 'anpassa', 'läs mer', 'hantera',
        'indstillinger', 'innstillinger', 'asetukset', 'ustawienia', 'spersonalizuj', 'dostosuj', 'preferencje', 'szczegóły', 'więcej informacji', 'nastavení'
    ];

    // "Reject and pay" options (consent-or-pay walls). Never clicked.
    const PAYWALL = [
        'subscribe', 'subscription', 'pay', 'ad-free', 'ad-lite', 'abonnieren', 'abonnement', 'abo', 'werbefrei', 'zahlen',
        "s'abonner", 'abonnez', 'payer', 'sans publicité', 'suscribirse', 'suscríbete', 'suscripción', 'pagar',
        'abbonati', 'abbonamento', 'assinar', 'abonneren', 'betalen', 'prenumerera', 'prenumeration', 'betala',
        'abonner', 'tilaa', 'subskrybuj', 'zapłać', 'předplatit',
        'purchase', 'buy', 'kaufen', 'acheter', 'comprar', 'acquista', 'köp', 'betaltjänst', 'contentpass', 'pur-abo'
    ];

    // Words that make an element look like a consent banner.
    const BANNER = [
        'cookie', 'cookies', 'consent', 'gdpr', 'tracking', 'privacy',
        'kakor', 'samtycke', 'datenschutz', 'einwilligung', 'consentement',
        'consentimiento', 'consenso', 'toestemming', 'samtykke', 'evästeet', 'ciasteczka', 'sütik'
    ];

    // A category that can't be switched off, even when its checkbox isn't marked disabled
    // ("Nödvändiga funktioner (alltid aktiva)", dustin.se)
    const ALWAYS_ON = [
        'always active', 'always on', 'alltid aktiva', 'alltid aktiv', 'immer aktiv', 'toujours actif', 'toujours actifs',
        'siempre activas', 'siempre activo', 'sempre attivi', 'altijd actief', 'altid aktive', 'alltid aktive', 'aina käytössä', 'zawsze aktywne'
    ];

    // "Accept all"-style labels must never be mistaken for a Save button.
    const ACCEPT_ALL = ACCEPT.filter(p => /\b(all|alle|alla|tout|todo|tutto|tudo|alles|kaikki|vše|wszystkie|wszystko)\b|すべて|모두|全部/.test(p));

    // --- Helpers ------------------------------------------------------------

    const regexCache = new Map();
    function phraseRegex(phrase) {
        let re = regexCache.get(phrase);
        if (!re) {
            const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // A letter or digit on either side means we're inside a longer word.
            // CJK has no spaces between words, so those phrases match anywhere.
            re = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(phrase)
                ? new RegExp(escaped, 'u')
                : new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, 'u');
            regexCache.set(phrase, re);
        }
        return re;
    }

    // Index of the first phrase found (lower = stronger), or -1.
    function matchIndex(text, phrases) {
        if (!text) return -1;
        for (let i = 0; i < phrases.length; i++) {
            if (phraseRegex(phrases[i]).test(text)) return i;
        }
        return -1;
    }

    function matchesAny(text, phrases) {
        return matchIndex(text, phrases) !== -1;
    }

    function isVisible(el, depth = 0) {
        if (!el || !el.isConnected) return false;
        // display: contents has no box of its own (Reddit's consent dialog): visible if a child is
        if (depth < 3 && getComputedStyle(el).display === 'contents') {
            return [...el.children].some(child => isVisible(child, depth + 1));
        }
        if (typeof el.checkVisibility === 'function') {
            if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        } else {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return true;
        // A zero-size wrapper around fixed content (CookieFirst's inline <dialog>): visible if that content is
        return depth < 3 && [...el.children].some(child =>
            /^(fixed|absolute)$/.test(getComputedStyle(child).position) && isVisible(child, depth + 1));
    }

    // Hover animations often repeat the label in a hidden copy: "AcceptAccept" -> "accept"
    function undouble(t) {
        const half = t.length / 2;
        if (half >= 2 && Number.isInteger(half)) {
            const a = t.slice(0, half).trim();
            if (a === t.slice(half).trim()) return a;
        }
        if (t.length >= 5 && (t.length - 1) % 2 === 0) {
            const h = (t.length - 1) / 2;
            if (t[h] === ' ' && t.slice(0, h) === t.slice(h + 1)) return t.slice(0, h);
        }
        return t;
    }

    function labelOf(el) {
        const options = [el.getAttribute('aria-label'), el.value, el.textContent, el.title]
            .map(t => undouble((t || '').replace(/\s+/g, ' ').trim().toLowerCase()))
            .filter(Boolean);
        // Prefer the first label short enough to be a button label
        return options.find(t => t.length <= 60) || options[0] || '';
    }

    // Links that navigate away are the main cause of reload loops.
    function wouldNavigate(el) {
        if (el.tagName !== 'A') return false;
        if (el.target === '_blank') return true;
        const href = el.getAttribute('href');
        if (!href || href.startsWith('#') || href.toLowerCase().startsWith('javascript:')) return false;
        try {
            const url = new URL(href, location.href);
            return url.origin + url.pathname !== location.origin + location.pathname;
        } catch (e) {
            return true;
        }
    }

    function safeClick(el) {
        if (!el || !isVisible(el) || wouldNavigate(el) || el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
        el.click();
        return true;
    }

    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function waitFor(fn, timeout = 4000, step = 200) {
        const end = Date.now() + timeout;
        while (Date.now() < end) {
            const result = fn();
            if (result) return result;
            await wait(step);
        }
        return null;
    }

    // Open and closed shadow roots. Extensions can reach closed ones (Transcend uses them);
    // pages like the settings page that load this file without chrome.dom only see open ones.
    function shadowOf(el) {
        if (el.shadowRoot) return el.shadowRoot;
        try {
            return (typeof chrome !== 'undefined' && chrome.dom && chrome.dom.openOrClosedShadowRoot)
                ? chrome.dom.openOrClosedShadowRoot(el) || null
                : null;
        } catch (e) {
            return null;
        }
    }

    // Document plus every shadow root.
    function collectRoots(root = document) {
        const roots = [root];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
        let node = walker.nextNode();
        while (node) {
            const shadow = shadowOf(node);
            if (shadow) roots.push(...collectRoots(shadow));
            node = walker.nextNode();
        }
        return roots;
    }

    // First visible element for any of the selectors, searching all roots.
    function query(selectors, roots = collectRoots()) {
        for (const sel of selectors || []) {
            for (const root of roots) {
                let matches = [];
                try {
                    matches = root.querySelectorAll(sel);
                } catch (e) {
                    break; // Invalid selector
                }
                // Not just the first match: a hidden copy can come first (CookieFirst's closed first layer)
                for (const el of matches) {
                    if (isVisible(el)) return el;
                }
            }
        }
        return null;
    }

    const BUTTON_SELECTOR = 'button, input[type="button"], input[type="submit"], a, [role="button"], [role="tab"], [class*="btn" i], [class*="button" i]';

    // Visible, short-labelled clickable elements inside root.
    function findButtons(root) {
        const buttons = [];
        for (const el of root.querySelectorAll(BUTTON_SELECTOR)) {
            if (!isVisible(el)) continue;
            const label = labelOf(el);
            if (!label || label.length > 60) continue;
            buttons.push({ element: el, label });
        }
        // A wrapper around other buttons isn't a button itself: keep the innermost ones
        return buttons.filter(b => !buttons.some(o => o !== b && b.element.contains(o.element)));
    }

    // Strongest button whose label is in `phrases`, skipping links away and `exclude` labels.
    function findByLabel(buttons, phrases, exclude = []) {
        let best = null;
        for (const b of buttons) {
            if (wouldNavigate(b.element) || matchesAny(b.label, exclude)) continue;
            const i = matchIndex(b.label, phrases);
            if (i !== -1 && (!best || i < best.i)) best = { ...b, i };
        }
        return best;
    }

    // Pick reject > accept > dismiss. Returns { button, kind } or null.
    function pickButton(buttons, { allowAccept = true } = {}) {
        let best = null;
        // A notice with only "Close" (indeks24.pl) has nothing to accept: closing it gives no consent
        const noticeOnly = !buttons.some(b => matchesAny(b.label, ACCEPT));
        for (const b of buttons) {
            if (matchesAny(b.label, AVOID) || matchesAny(b.label, PAYWALL) || wouldNavigate(b.element)) continue;
            const r = matchIndex(b.label, REJECT);
            const a = allowAccept ? matchIndex(b.label, ACCEPT) : -1;
            const d = allowAccept || noticeOnly ? matchIndex(b.label, DISMISS) : -1;
            let rank = null;
            if (r !== -1) rank = r / 1000;
            else if (a !== -1) rank = 1 + a / 1000;
            else if (d !== -1 && b.label.length <= 12) rank = 2 + d / 1000;
            if (rank !== null && (!best || rank < best.rank)) {
                best = { button: b, rank, kind: rank < 1 ? 'reject' : rank < 2 ? 'accept' : 'dismiss' };
            }
        }
        return best;
    }

    // Buttons in a banner, minus any the provider says never to click
    function usableButtons(root, provider = {}) {
        const buttons = findButtons(root);
        if (!provider.skip) return buttons;
        return buttons.filter(b => {
            try { return !b.element.matches(provider.skip); } catch (e) { return true; }
        });
    }

    // --- Settings layer ("Manage options" -> untick everything -> Save) -----

    function isOn(el) {
        return el.tagName === 'INPUT' ? el.checked : el.getAttribute('aria-checked') === 'true';
    }

    // The required category: its own label, or a short row around it, says necessary / always active
    function isRequiredToggle(el) {
        const label = (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest('label');
        const own = `${el.value || ''} ${el.getAttribute('aria-label') || ''} ${label ? label.textContent : ''}`.toLowerCase();
        if (matchesAny(own, ALWAYS_ON) || /^\s*(strictly )?necessary\s*$/.test(el.value || '')) return true;
        for (let row = el.parentElement, i = 0; row && i < 3; row = row.parentElement, i++) {
            const text = (row.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (text.length > 120) break;
            if (matchesAny(text, ALWAYS_ON)) return true;
        }
        return false;
    }

    // Switched-on, changeable toggles. Hidden inputs behind custom switches count too.
    function findToggles(scope) {
        const toggles = [];
        for (const el of scope.querySelectorAll('input[type="checkbox"], [role="switch"], [role="checkbox"]')) {
            const locked = el.disabled || el.getAttribute('aria-disabled') === 'true' || isRequiredToggle(el);
            if (isOn(el) && !locked) toggles.push(el);
        }
        return toggles;
    }

    // The "Required only" option in a radio group of consent levels (selected or not), or null.
    function minimalRadio(scope) {
        const groups = new Map();
        for (const el of scope.querySelectorAll('input[type="radio"]')) {
            if (!el.name || el.disabled) continue;
            if (!groups.has(el.name)) groups.set(el.name, []);
            groups.get(el.name).push(el);
        }
        for (const radios of groups.values()) {
            if (radios.length < 2 || radios.length > 6) continue;
            const minimal = radios.find(r => {
                const label = (r.id && scope.querySelector(`label[for="${CSS.escape(r.id)}"]`)) || r.closest('label');
                // The level's name opens the label ("Required (Oatmeal raisin...): ..."), the description follows
                const text = (label ? label.textContent : r.value || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 40);
                return matchesAny(text, MINIMAL);
            });
            if (minimal) return minimal;
        }
        return null;
    }

    function findSave(scope, hints = {}) {
        const bySelector = query(hints.save, [scope.getRootNode ? scope.getRootNode() : document]);
        if (bySelector) return bySelector;
        const match = findByLabel(findButtons(scope), SAVE, [...ACCEPT_ALL, ...REJECT]);
        return match ? match.element : null;
    }

    function rejectButtonsIn(el) {
        return findButtons(el).filter(b => matchesAny(b.label, REJECT) && !matchesAny(b.label, PAYWALL) && !wouldNavigate(b.element));
    }

    // hints: the provider's selectors, so a Save button with an unfamiliar label still counts
    function hasLayerControls(el, hints = {}) {
        return (findToggles(el).length > 0 || rejectButtonsIn(el).length >= 2 || !!minimalRadio(el)) && !!findSave(el, hints);
    }

    const LAYER_SELECTOR = [
        '[role="dialog"]', '[aria-modal="true"]', 'dialog[open]', '[id*="consent" i]', '[class*="consent" i]',
        '[id*="cookie" i]', '[class*="cookie" i]', '[id*="privacy" i]', '[class*="privacy" i]', '[class*="cmp" i]'
    ].join(',');

    // Settings where every optional switch is already off (inet.se, auctionet.com): saving as-is is the reject.
    // Not for opt-out boxes ("Do not sell"), where unticked means consent.
    function isAllOffLayer(el) {
        const text = (el.textContent || '').toLowerCase();
        if (text.length > 8000 || !/cookie|consent|kakor|samtyck|samtykke|einwilligung/.test(text) || findToggles(el).length) return false;
        const boxes = [...el.querySelectorAll('input[type="checkbox"], [role="switch"], [role="checkbox"]')].filter(box =>
            !box.disabled && box.getAttribute('aria-disabled') !== 'true' && !isRequiredToggle(box) &&
            (isVisible(box) || (box.parentElement && isVisible(box.parentElement))));
        if (!boxes.length || /opt.?out|do.?not.?sell|ccpa/.test(text)) return false;
        return !!findSave(el);
    }

    // The settings layer that appeared after clicking "Manage options".
    function findLayer(banner, hints = {}) {
        const roots = collectRoots();
        if (hints.layer) {
            const el = query([hints.layer], roots);
            if (el && (hasLayerControls(el, hints) || findButtons(el).some(b => matchesAny(b.label, REJECT)))) return el;
            // Switches the provider names (OneTrust keeps them in hidden tabs) plus a Save button is enough
            if (el && hints.toggles && el.querySelector(hints.toggles) && findSave(el, hints)) return el;
            // Every switch already off (CookieYes, superpharm.pl): saving as-is is the reject
            if (el && el.querySelector('input[type="checkbox"]:not(:disabled), [role="switch"]:not([aria-disabled="true"])') && findSave(el, hints)) return el;
        }
        const found = [];
        const allOff = [];
        if (isVisible(banner)) {
            if (hasLayerControls(banner)) found.push(banner);
            else if (isAllOffLayer(banner)) allOff.push(banner);
        }
        for (const root of roots) {
            for (const el of root.querySelectorAll(LAYER_SELECTOR)) {
                if (el === banner || el.tagName === 'BODY' || el.tagName === 'HTML' || !isVisible(el)) continue;
                if (hasLayerControls(el)) found.push(el);
                else if (isAllOffLayer(el)) allOff.push(el);
            }
        }
        // Outermost wins so the whole dialog (tabs, footer, Save) is in scope.
        // Nothing to switch off: innermost, so Save can't be some other form's button.
        return found.find(el => !found.some(o => o !== el && o.contains(el))) ||
            allOff.find(el => !allOff.some(o => o !== el && el.contains(o))) || null;
    }

    // Returns { kind: 'reject' | 'settings', toggles, layer } or null if this route didn't work.
    async function rejectViaSettings(banner, hints = {}) {
        let layer = hints.isLayer || hasLayerControls(banner, hints) ? banner : null;

        if (!layer) {
            const open = hints.openElement || query(hints.open) ||
                (findByLabel(usableButtons(banner, hints), OPEN, [...ACCEPT, ...PAYWALL]) || {}).element;
            if (!open || !safeClick(open)) return null;
            // The settings open somewhere this frame can't see (e.g. a new iframe); that frame takes over
            if (hints.handoff) return { kind: 'handoff' };
            layer = await waitFor(() => findLayer(banner, hints));
            if (!layer) return null;
            // Switches can render off and flip on once the site loads its defaults
            if (!findToggles(layer).length) await wait(400);
        }

        // 1. "Reject all" / "Object all" inside the layer. The layer's container can appear
        //    before its content (Didomi), so give a known reject button a moment to render.
        let hinted = hints.reject ? await waitFor(() => query(hints.reject), 2500) : null;
        // Let the layer finish rendering before clicking (Didomi ignores early clicks)
        if (hinted) {
            await wait(600);
            hinted = query(hints.reject);
        }
        const rejectButtons = hinted ? [hinted] : usableButtons(layer, hints)
            .filter(b => matchesAny(b.label, REJECT) && !matchesAny(b.label, PAYWALL) && !wouldNavigate(b.element))
            .map(b => b.element);
        // "Reject all" closes the layer; per-purpose "Reject" buttons don't, so click them all (capped)
        let clicked = 0;
        for (const btn of rejectButtons.slice(0, 40)) {
            if (!safeClick(btn)) continue;
            clicked++;
            await wait(clicked === 1 ? 400 : 120);
            if (!isVisible(layer)) return { kind: 'reject', toggles: 0, layer };
        }

        // 2. Legitimate interest tab, then its "Object all"
        const liTab = findByLabel(findButtons(layer), LEGIT_INTEREST);
        if (liTab && liTab.label.length <= 40 && safeClick(liTab.element)) {
            await wait(400);
            for (const b of findButtons(layer).filter(b => matchesAny(b.label, REJECT)).slice(0, 2)) {
                safeClick(b.element);
                await wait(200);
            }
        }

        // 3. Switch off everything that's still on (capped: vendor lists can be huge).
        //    Re-check each one first: some layers show every switch twice and keep the pair in sync
        //    (Cookiebot's main and "Inline" switches, electrokit.com), so clicking the twin of one
        //    we just switched off would switch both back on.
        let toggles = 0;
        for (let pass = 0; pass < 2; pass++) {
            for (const toggle of findToggles(layer).slice(0, 400)) {
                if (!isOn(toggle)) continue;
                toggle.click();
                toggles++;
            }
            if (!findToggles(layer).length) break;
            await wait(150);
        }
        // Provider switches that sit in tabs not shown yet (OneTrust): turn off any that are on
        if (hints.toggles) {
            for (const input of layer.querySelectorAll(hints.toggles)) {
                if (!input.checked || input.disabled) continue;
                input.click();
                toggles++;
            }
        }
        // On/off button pairs instead of switches (Commanders Act): press "Off" where the category is on
        if (hints.offButtons) {
            for (const btn of [...layer.querySelectorAll(hints.offButtons)].slice(0, 40)) {
                btn.click();
                toggles++;
            }
        }
        // Consent levels as radio buttons: pick the necessary-only level
        const radio = minimalRadio(layer);
        if (radio && !radio.checked) {
            radio.click();
            toggles++;
        }
        if (toggles) await wait(250);

        // 4. Save. Never while an optional switch is still on: saving would consent to it.
        if (findToggles(layer).length || (hints.offButtons && layer.querySelector(hints.offButtons))) {
            return clicked ? { kind: 'reject', toggles, layer } : null;
        }
        const save = findSave(layer, hints);
        if (!save || !safeClick(save)) return clicked ? { kind: 'reject', toggles, layer } : null;
        return { kind: 'settings', toggles: toggles + clicked, layer };
    }

    // After a "Do Not Sell" click: tick the opt-out box in the form it opened and save
    // (CookieYes in the US, housefresh.com). The click alone only opens the form.
    async function completeOptOut(hints = {}) {
        const box = await waitFor(() => {
            for (const root of collectRoots()) {
                for (const el of root.querySelectorAll('input[type="checkbox"], [role="switch"], [role="checkbox"]')) {
                    if (el.disabled || !(isVisible(el) || (el.parentElement && isVisible(el.parentElement)))) continue;
                    const label = (el.id && root.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest('label');
                    const text = `${el.id} ${el.name || ''} ${el.className} ${el.getAttribute('aria-label') || ''} ${label ? label.textContent : ''}`.toLowerCase();
                    if (/opt.?out|do.?not.?sell|ccpa/.test(text)) return el;
                }
            }
            return null;
        }, 2000);
        if (!box) return null;
        if (!isOn(box)) box.click();
        await wait(200);
        if (!isOn(box)) return null;
        // The nearest container around the box that has a Save button is the form
        let save = null;
        for (let el = box.parentElement, i = 0; el && i < 8 && !save; el = el.parentElement, i++) {
            save = findSave(el, {}) || findSave(el, hints);
            if (save && !el.contains(save)) save = null;
        }
        if (!save || matchesAny(labelOf(save), [...ACCEPT_ALL, 'cancel']) || !safeClick(save)) return null;
        // No layer to verify: CookieYes confirms ("Your opt-out preference has been honored") and
        // closes the form itself after a countdown, longer than the check after a click
        return { layer: null, label: labelOf(save) };
    }

    // --- Providers ----------------------------------------------------------
    // Selectors are full CSS selectors, strongest first.

    const CMP_REGISTRY = [
        {
            name: 'OneTrust',
            checkGlobal: () => !!(window.OneTrust || window.OnetrustActiveGroups),
            banner: '#onetrust-banner-sdk, #onetrust-pc-sdk',
            reject: ['#onetrust-reject-all-handler', '.ot-pc-refuse-all-handler'],
            settings: {
                open: ['#onetrust-pc-btn-handler'], layer: '#onetrust-pc-sdk', reject: ['.ot-pc-refuse-all-handler'], save: ['.save-preference-btn-handler'],
                toggles: 'input.category-switch-handler, input.category-vendors-handler'
            },
            accept: ['#onetrust-accept-btn-handler']
        },
        {
            name: 'Cookiebot',
            checkGlobal: () => !!window.Cookiebot,
            banner: '#CybotCookiebotDialog',
            reject: ['#CybotCookiebotDialogBodyButtonDecline'],
            settings: {
                open: ['#CybotCookiebotDialogBodyLevelButtonCustomize', '#CybotCookiebotDialogNavDetails'],
                layer: '#CybotCookiebotDialog',
                // "Avvisa"/"Deny" is hidden on some first layers and appears once the details are open
                reject: ['#CybotCookiebotDialogBodyButtonDecline'],
                save: ['#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowallSelection', '#CybotCookiebotDialogBodyButtonAcceptSelected']
            },
            accept: ['#CybotCookiebotDialogBodyButtonAccept', '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll']
        },
        {
            name: 'Google Funding Choices',
            // Common on ad-funded news sites: "Manage options" -> consent + legitimate interest toggles -> "Confirm choices"
            banner: '.fc-consent-root .fc-dialog-container, .fc-consent-root .fc-dialog',
            reject: ['.fc-cta-do-not-consent', '.fc-data-preferences-dialog .fc-cta-do-not-consent'],
            settings: { open: ['.fc-cta-manage-options'], layer: '.fc-consent-root', save: ['.fc-confirm-choices'] },
            accept: ['.fc-cta-consent']
        },
        {
            name: 'InMobi Choice',
            // Formerly Quantcast Choice. First layer is often only "More options" + "Agree".
            banner: '.qc-cmp2-container, #qc-cmp2-container',
            reject: ['.qc-cmp2-summary-buttons button[mode="secondary"][aria-label*="disagree" i]'],
            settings: { layer: '.qc-cmp2-container' },
            accept: ['.qc-cmp2-summary-buttons button[mode="primary"]']
        },
        {
            name: 'Didomi',
            banner: '#didomi-notice, #didomi-popup, .didomi-popup-container',
            reject: ['#didomi-notice-disagree-button', '.didomi-continue-without-agreeing'],
            settings: { open: ['#didomi-notice-learn-more-button'], layer: '#didomi-popup, .didomi-consent-popup', reject: ['#btn-toggle-disagree'], save: ['#btn-toggle-save'] },
            accept: ['#didomi-notice-agree-button']
        },
        {
            name: 'Sourcepoint',
            // Message and privacy manager each live in their own iframe; this script runs in both (all_frames).
            // The top page only reports the CMP.
            checkGlobal: () => !!(window._sp_ || document.querySelector('[id^="sp_message_container"]')),
            detect: () => sourcepointFrame(),
            reject: ['.sp_choice_type_REJECT_ALL', '.sp_choice_type_13'],
            settings: { open: ['.sp_choice_type_12'], handoff: true, save: ['.sp_choice_type_SAVE_AND_EXIT'] },
            accept: ['.sp_choice_type_11'],
            skip: '[class*="sp_choice_type_"]:not(.sp_choice_type_11):not(.sp_choice_type_12):not(.sp_choice_type_13):not(.sp_choice_type_REJECT_ALL):not(.sp_choice_type_SE)'
        },
        {
            name: 'Transcend',
            // Lives in a closed shadow root
            checkGlobal: () => !!document.getElementById('transcend-consent-manager'),
            detect: () => {
                const host = document.getElementById('transcend-consent-manager');
                const root = host && shadowOf(host);
                if (!root) return null;
                return [...root.querySelectorAll('[role="dialog"], [aria-modal="true"], div')]
                    .find(el => el.querySelector('button') && /cookie|consent|privacy/i.test(el.textContent || '') && isVisible(el)) || null;
            }
        },
        {
            name: 'Usercentrics',
            checkGlobal: () => !!window.UC_UI,
            banner: '[data-testid="uc-default-banner"], #uc-center-container, #uc-main-dialog, #usercentrics-cmp-ui, #usercentrics-root',
            reject: ['[data-testid="uc-deny-all-button"]', '#uc-btn-deny', '[data-action-type="deny"]', 'button.uc-deny-button'],
            settings: { open: ['[data-testid="uc-more-button"]'], save: ['[data-testid="uc-save-button"]'] },
            accept: ['[data-testid="uc-accept-all-button"]']
        },
        {
            name: 'CookieYes',
            banner: '.cky-consent-container',
            reject: ['.cky-btn-reject'],
            settings: { open: ['.cky-btn-customize'], layer: '.cky-preference-center', save: ['.cky-btn-preferences'] },
            accept: ['.cky-btn-accept']
        },
        {
            name: 'Complianz',
            banner: '.cmplz-cookiebanner',
            reject: ['.cmplz-deny'],
            settings: { open: ['.cmplz-view-preferences'], save: ['.cmplz-save-preferences'] },
            accept: ['.cmplz-accept']
        },
        { name: 'Osano', banner: '.osano-cm-window', reject: ['.osano-cm-denyAll', '.osano-cm-deny'], accept: ['.osano-cm-accept'] },
        {
            name: 'TrustArc',
            banner: '#truste-consent-track',
            reject: ['#truste-consent-required'],
            // US notices only have "OK" and "Adjust preferences"; the preference centre is in a shadow root (twilio.com)
            settings: { open: ['#truste-show-consent'], layer: '.wrapper:has(.declineAllButtonLower)', reject: ['.declineAllButtonLower'] },
            accept: ['#truste-consent-button']
        },
        {
            name: 'CookieFirst',
            // Newer versions mount <dialog class="cookiefirst-root"> (apteline.pl, recepta.pl)
            banner: '#cookiefirst-root, .cookiefirst-root',
            reject: ['[data-cookiefirst-action="reject"]'],
            settings: { open: ['[data-cookiefirst-action="adjust"]'], layer: '.cookiefirst-root', save: ['[data-cookiefirst-action="save"]'] },
            accept: ['[data-cookiefirst-action="accept"]']
        },
        { name: 'Termly', banner: '#termly-code-snippet-support', reject: ['[data-tid="banner-decline"]'], accept: ['[data-tid="banner-accept"]'] },
        { name: 'Iubenda', banner: '#iubenda-cs-banner', reject: ['.iubenda-cs-reject-btn'], accept: ['.iubenda-cs-accept-btn'] },
        { name: 'Civic Cookie Control', banner: '#ccc', reject: ['#ccc-reject-settings', '#ccc-notify-reject'], accept: ['#ccc-notify-accept'] },
        { name: 'CookieHub', banner: '.ch2-container', reject: ['.ch2-deny-all-btn'], accept: ['.ch2-allow-all-btn'] },
        { name: 'Consent Manager', banner: '#cmpbox', reject: ['.cmpboxbtnno'], accept: ['.cmpboxbtnyes'] },
        { name: 'Axeptio', banner: '#axeptio_overlay', reject: ['#axeptio_btn_dismiss'], accept: ['#axeptio_btn_acceptAll'] },
        { name: 'Piwik PRO', banner: '#ppms_cm_popup_overlay', reject: ['#ppms_cm_reject-all'], accept: ['#ppms_cm_agree-to-all'] },
        { name: 'Cookie Information', banner: '#coiBannerContainer, #coiOverlay', reject: ['.coi-banner__decline', '#declineButton'], accept: ['.coi-banner__accept'] },
        { name: 'Borlabs Cookie', banner: '#BorlabsCookieBox', reject: ['[data-cookie-refuse]', '.borlabs-cookie-refuse'], accept: ['[data-cookie-accept]'] },
        { name: 'Real Cookie Banner', banner: '.rcb-cookie-banner', reject: ['.rcb-btn-deny'] },
        { name: 'GDPR Cookie Consent', banner: '.cli-modal-dialog, #cookie-law-info-bar', reject: ['#wt-cli-reject-btn', '.wt-cli-reject-btn'], accept: ['#cookie_action_close_header'] },
        { name: 'CookieScript', banner: '#cookiescript_injected', reject: ['#cookiescript_reject'], accept: ['#cookiescript_accept'] },
        {
            name: 'Finsweet Cookie Consent',
            // Common on Webflow sites; fs-cc is v1, fs-consent-element the newer attribute set
            banner: '[fs-cc="banner"], [fs-consent-element="banner"]',
            reject: ['[fs-cc="deny"]', '[fs-consent-element="deny"]'],
            settings: { open: ['[fs-cc="open-preferences"]', '[fs-consent-element="open-preferences"]'], layer: '[fs-cc="preferences"], [fs-consent-element="preferences"]', save: ['[fs-cc="submit"]', '[fs-consent-element="submit"]'] },
            accept: ['[fs-cc="allow"]', '[fs-consent-element="allow"]']
        },
        {
            name: 'Askås',
            // Swedish shop platform: span "buttons", no Reject; the settings start with every optional box unticked (caiacosmetics.se)
            banner: '#cookie_consent:has(#cookie_consent_manage_rec)',
            settings: { open: ['#cookie_consent_manage'], layer: '#cookie_consent_manager', save: ['#cookie_consent_manager_confirm'] },
            accept: ['#cookie_consent_manage_rec', '#cookie_consent_manager_accept']
        },
        {
            name: 'Commanders Act',
            // TrustCommander. Some banners only offer Accept and "Manage cookies", which opens the settings in
            // an iframe from cdn.trustcommander.net; this script runs there too (all_frames) and saves from it.
            // The settings start with every optional category off (mrporter.com).
            detect: (root = document) => location.hostname === 'cdn.trustcommander.net'
                ? visible(root, '#privacy-cat-modal')
                : visible(root, '#footer_tc_privacy, #popin_tc_privacy'),
            settings: {
                open: ['#footer_tc_privacy_button_2', '#popin_tc_privacy_button_2'], handoff: true,
                layer: '#privacy-cat-modal', firstLayer: true,
                offButtons: '.btn-toggle:not(.hide):has(> .btn-yes.btn-primary) > .btn-no',
                save: ['#privacy-cat-modal .modal-footer button.btn-primary:not(#custom-accept-all-btn)']
            },
            accept: ['#footer_tc_privacy_button', '#popin_tc_privacy_button', '#custom-accept-all-btn']
        },
        {
            name: 'Ketch',
            // #lanyard_root itself has no size and the fixed dialog sits too deep for isVisible to find
            checkGlobal: () => !!document.getElementById('lanyard_root'),
            detect: () => query(['#lanyard_root #ketch-banner', '#lanyard_root #ketch-modal', '#lanyard_root [role="dialog"]', '#lanyard_root']),
            reject: ['#ketch-banner-button-secondary', '[aria-label="Reject All" i]'],
            // Sometimes the purposes modal comes first; its Reject All only switches off, Confirm saves (apollo.io)
            settings: { layer: '#ketch-purposes-modal', firstLayer: true, reject: ['#ketch-purposes-modal [aria-label="Reject All" i]'], save: ['#ketch-purposes-modal [aria-label="Confirm" i]'] },
            accept: ['#ketch-banner-button-primary']
        },
        // Not #silktide-wrapper: it keeps a floating cookie icon after the choice, which reopens the preferences (eu-startups.com)
        { name: 'Silktide', banner: '#silktide-banner', reject: ['.silktide-reject-all', '#silktide-banner .reject-all'], accept: ['.silktide-accept-all', '#silktide-banner .accept-all'] },
        // The buttons live in a blank iframe; the page around it only holds #main-cookie-banner
        { name: 'Secure Privacy', banner: '#main-cookie-banner.sp-banner-show, [id^="banner-"].sp-banner-show', reject: ['.evSpRejectBtn'], accept: ['.evSpAcceptBtn'] }
    ];

    function visible(root, selector) {
        const el = root.querySelector(selector);
        return isVisible(el) ? el : null;
    }

    function sourcepointFrame() {
        if (window === window.top) return null;
        const marker = document.querySelector('[class*="sp_choice_type"], .pm-tab');
        if (!marker) return null;
        // The frame's <body> is often 0px tall (absolutely positioned content), so use the root
        const el = marker.closest('.message-container, .message, #notice') || document.documentElement;
        return isVisible(el) ? el : null;
    }

    function detectProvider(provider, root) {
        return provider.detect ? provider.detect(root) : visible(root, provider.banner);
    }

    // Shared by known providers and heuristic banners.
    // Returns { kind, toggles?, layer? } on a click, or null if nothing suitable was found.
    async function resolveBanner(banner, provider = {}, { deep = true, allowAccept = true } = {}) {
        // The provider's settings layer is what's showing (Ketch's purposes modal on apollo.io): its
        // "Reject all" only switches things off, so go through the settings route, which also saves
        const shownLayer = deep && provider.settings && provider.settings.firstLayer ? query([provider.settings.layer]) : null;
        if (shownLayer && isVisible(shownLayer) && findSave(shownLayer, provider.settings)) {
            const viaLayer = await rejectViaSettings(shownLayer, { ...provider.settings, isLayer: true, skip: provider.skip });
            if (viaLayer) return viaLayer;
        }

        const rejectSel = query(provider.reject);
        if (rejectSel && !matchesAny(labelOf(rejectSel), PAYWALL) && safeClick(rejectSel)) return { kind: 'reject', label: labelOf(rejectSel) };

        // Consent-or-pay: the only way to reject is a subscription. Never go there.
        if (deep && hasLayerControls(banner, provider.settings)) {
            const viaSettings = await rejectViaSettings(banner, { ...(provider.settings || {}), skip: provider.skip });
            if (viaSettings) return viaSettings;
        }

        const buttons = usableButtons(banner, provider);
        // A reject-looking button the provider says never to click (Schibsted's "reject ads") is a paid route too
        const payWall = findButtons(banner).some(b => matchesAny(b.label, REJECT) &&
            (matchesAny(b.label, PAYWALL) || !buttons.some(u => u.element === b.element)));

        const reject = pickButton(buttons, { allowAccept: false });
        if (reject && safeClick(reject.button.element)) {
            if (matchesAny(reject.button.label, CCPA_OPT_OUT)) {
                const optOut = await completeOptOut(provider.settings || {});
                if (optOut) return { kind: 'reject', label: `${reject.button.label} + ${optOut.label}`, layer: optOut.layer };
            }
            return { kind: reject.kind, label: reject.button.label };
        }

        // "Allow selection" with every optional box already unticked is a reject (Cookiebot's first layer, DR)
        const boxes = [...banner.querySelectorAll('input[type="checkbox"], [role="switch"], [role="checkbox"]')]
            .filter(el => !(el.disabled || el.getAttribute('aria-disabled') === 'true'));
        if (!payWall && boxes.length && !findToggles(banner).length) {
            const save = findSave(banner, provider.settings || {});
            if (save && isVisible(save) && banner.contains(save) && safeClick(save)) return { kind: 'reject', label: labelOf(save) };
        }

        // On a consent-or-pay wall the settings route tends to end on a payment page
        // (rejecting the ads purpose is what costs money), so don't go there.
        if (deep && !payWall) {
            const viaSettings = await rejectViaSettings(banner, { ...(provider.settings || {}), skip: provider.skip });
            if (viaSettings) return viaSettings;
        }

        if (!allowAccept) return payWall ? { kind: 'none', payWall } : null;
        const acceptSel = query(provider.accept);
        if (acceptSel && safeClick(acceptSel)) return { kind: 'accept', payWall };
        if (!isVisible(banner)) return null;
        const accept = pickButton(usableButtons(banner, provider), { allowAccept: true });
        if (accept && safeClick(accept.button.element)) return { kind: accept.kind, payWall };
        return payWall ? { kind: 'none', payWall } : null;
    }

    window.CA = {
        REJECT, ACCEPT, AVOID, BANNER,
        matchesAny, isVisible, wouldNavigate, safeClick, findButtons,
        collectRoots, detectProvider, rejectViaSettings, resolveBanner
    };
    window.CMP_REGISTRY = CMP_REGISTRY;
})();
