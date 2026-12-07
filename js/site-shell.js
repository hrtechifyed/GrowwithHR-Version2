/**
 * GrowWithHR shared site shell
 * ------------------------------------------------------------
 * Canonical logo, navigation and footer for every public page.
 * Analysis engines live under one Analyze menu so the top-level
 * navigation does not grow every time a specialist engine is added.
 */
(function siteShellBootstrap(window, document) {
    "use strict";

    const THEME_VERSION = "20261207-brand-graphics";
    const NAV_VERSION = "20261207-brand-graphics";

    const ANALYZE_ITEMS = Object.freeze([
        { key: "organization", label: "Organization & Growth", href: "organization-intelligence.html" },
        { key: "compliance", label: "HR Compliance Readiness", href: "compliance-intelligence.html", scope: "India only" },
        { key: "toolkit", label: "Founder & Leader Toolkit", href: "founder-toolkit.html" }
    ]);

    const NAV_ITEMS = Object.freeze([
        { key: "demo", label: "Founder Demo", href: "index.html#founder-decision-demo" },
        { key: "sample", label: "Sample Reports", href: "sample-reports.html" }
    ]);

    const MORE_ITEMS = Object.freeze([
        { label: "About", href: "more-info.html#about" },
        { label: "Security & Data", href: "security.html" },
        { label: "Privacy", href: "more-info.html#privacy" },
        { label: "Terms", href: "terms.html" },
        { label: "Sources & Methodology", href: "official-resources.html" }
    ]);

    const FOOTER_ITEMS = Object.freeze([
        { label: "Founding Beta", href: "founding-beta.html" },
        { label: "My Reports", href: "my-reports.html" },
        { label: "About", href: "more-info.html#about" },
        { label: "Privacy", href: "more-info.html#privacy" },
        { label: "Contact", href: "mailto:hrtechifyed@gmail.com" }
    ]);

    const FOOTER_RIGHTS = "© 2026 HRTechify. All rights reserved.";

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function normalizePrefix(prefix) {
        const value = String(prefix || "").trim();
        if (!value || value === "./") return "";
        return value.endsWith("/") ? value : `${value}/`;
    }

    function inferRootPrefix() {
        const bodyPrefix = document.body?.dataset?.siteRoot || "";
        if (bodyPrefix) return normalizePrefix(bodyPrefix);
        const script = document.currentScript || Array.from(document.scripts).find((item) => {
            const source = item.getAttribute("src") || "";
            return /(?:^|\/)js\/site-shell\.js(?:[?#].*)?$/.test(source);
        });
        if (!script) return "";
        const source = (script.getAttribute("src") || "").replace(/[?#].*$/, "");
        const marker = "js/site-shell.js";
        const markerIndex = source.lastIndexOf(marker);
        if (markerIndex === -1) return "";
        return normalizePrefix(source.slice(0, markerIndex));
    }

    function withRoot(prefix, path) {
        if (!path) return prefix;
        if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith("#")) return path;
        return `${prefix}${path}`;
    }

    function currentFileName() {
        const pathname = window.location.pathname || "";
        if (!pathname || pathname.endsWith("/")) return "index.html";
        return pathname.split("/").filter(Boolean).pop() || "index.html";
    }

    function inferActiveNav() {
        if (currentFileName() === "index.html") return window.location.hash === "#founder-decision-demo" ? "demo" : "home";
        const activeByFile = {
            "intelligence-hub.html": "analyze",
            "founder-toolkit.html": "analyze",
            "decision-review.html": "analyze",
            "global-strategy.html": "analyze",
            "global-work-design.html": "analyze",
            "global-board-readiness.html": "analyze",
            "organization-intelligence.html": "analyze",
            "organization-structure-report.html": "analyze",
            "compliance-intelligence.html": "analyze",
            "analyze-company.html": "analyze",
            "workforce-capability-planning.html": "analyze",
            "workforce-capability-report.html": "analyze",
            "decision-scenario-studio.html": "analyze",
            "my-reports.html": "more",
            "official-resources.html": "more",
            "organization-structure-methodology.html": "more",
            "founding-beta.html": "more",
            "workforce-capability-methodology.html": "more",
            "sample-reports.html": "sample",
            "sample-advisory-report.html": "sample",
            "executive-advisory-report.html": "more",
            "more-info.html": "more",
            "security.html": "more",
            "terms.html": "more"
        };
        const byFile = activeByFile[currentFileName()];
        if (byFile) return byFile;
        const explicit = (document.body?.dataset?.activeNav || "").trim().toLowerCase();
        const aliases = {
            home: "home",
            analyze: "analyze",
            analysis: "analyze",
            organization: "analyze",
            compliance: "analyze",
            workforce: "analyze",
            "workforce-capability": "analyze",
            reports: "more",
            resources: "more",
            sample: "sample",
            more: "more"
        };
        return aliases[explicit] || "";
    }

    function navLinkMarkup(item, prefix, activeKey) {
        const isActive = item.key === activeKey;
        return `<a class="site-nav-link${isActive ? " is-active" : ""}" href="${escapeHtml(withRoot(prefix, item.href))}" data-nav-key="${escapeHtml(item.key)}" ${isActive ? (item.key === "demo" ? 'aria-current="location"' : 'aria-current="page"') : ""}>${escapeHtml(item.label)}</a>`;
    }

    function menuItemMarkup(item, prefix) {
        const scopeId = item.scope ? `tool-scope-${item.key}` : "";
        return `<a href="${escapeHtml(withRoot(prefix, item.href))}" data-analysis-key="${escapeHtml(item.key || "")}" ${scopeId ? `aria-describedby="${scopeId}"` : ""}>${escapeHtml(item.label)}${scopeId ? ` <small id="${scopeId}" aria-hidden="true" class="site-nav-scope">${escapeHtml(item.scope)}</small>` : ""}</a>`;
    }

    function moreItemMarkup(item, prefix) {
        return `<a href="${escapeHtml(withRoot(prefix, item.href))}">${escapeHtml(item.label)}</a>`;
    }

    function footerItemMarkup(item, prefix) {
        return `<a href="${escapeHtml(withRoot(prefix, item.href))}">${escapeHtml(item.label)}</a>`;
    }

    function buildHeader(prefix, activeKey) {
        const header = document.createElement("header");
        header.className = "site-header-shell";
        header.dataset.siteShellHeader = "";
        header.innerHTML = `
            <div class="site-header-shell__inner">
                <a class="site-brand-logo" href="${escapeHtml(withRoot(prefix, "index.html#home"))}" aria-label="GrowWithHR home" ${activeKey === "home" ? 'aria-current="page"' : ""}>
                    <img src="${escapeHtml(withRoot(prefix, "assets/hrtechify-logo.png"))}" alt="HRTechify">
                </a>
                <nav class="site-nav-glass" aria-label="Primary navigation">
                    <span class="site-product-name">GrowWithHR</span>
                    <button class="site-nav-toggle" type="button" aria-label="Open navigation" aria-controls="siteNavLinks" aria-expanded="false"><span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span></button>
                    <div class="site-nav-links" id="siteNavLinks">
                        ${navLinkMarkup(NAV_ITEMS[0], prefix, activeKey)}
                        <div class="site-nav-analyze${activeKey === "analyze" ? " is-active" : ""}">
                            <button class="site-nav-analyze__toggle" type="button" aria-expanded="false" aria-controls="siteAnalyzeMenu" ${activeKey === "analyze" ? 'aria-current="page"' : ""}><span>Analyze</span><span class="site-nav-analyze__chevron" aria-hidden="true">⌄</span></button>
                            <div class="site-nav-analyze__menu" id="siteAnalyzeMenu" hidden aria-label="Analysis navigation">${ANALYZE_ITEMS.map((item) => menuItemMarkup(item, prefix)).join("")}</div>
                        </div>
                        ${navLinkMarkup(NAV_ITEMS[1], prefix, activeKey)}
                        <div class="site-nav-more${activeKey === "more" ? " is-active" : ""}">
                            <button class="site-nav-more__toggle" type="button" aria-expanded="false" aria-controls="siteMoreMenu" ${activeKey === "more" ? 'aria-current="page"' : ""}><span>More</span><span class="site-nav-more__chevron" aria-hidden="true">⌄</span></button>
                            <div class="site-nav-more__menu" id="siteMoreMenu" hidden aria-label="More navigation">${MORE_ITEMS.map((item) => moreItemMarkup(item, prefix)).join("")}</div>
                        </div>
                    </div>
                </nav>
            </div>`;
        return header;
    }

    function buildFooter(prefix) {
        const footer = document.createElement("footer");
        footer.className = "site-footer";
        footer.dataset.siteShellFooter = "";
        footer.innerHTML = `
            <div class="site-footer__inner">
                <p class="site-footer__brand-line"><strong>GrowWithHR</strong> by HRTechify</p>
                <nav class="site-footer__nav" aria-label="Footer navigation">${FOOTER_ITEMS.map((item) => footerItemMarkup(item, prefix)).join("")}</nav>
                <p class="site-footer__rights-line">${escapeHtml(FOOTER_RIGHTS)}</p>
            </div>`;
        return footer;
    }

    function placeHeader(header) {
        const oldHeaders = Array.from(document.body?.querySelectorAll("[data-site-shell-header], nav.navbar, header.site-header-shell") || []);
        const anchor = oldHeaders.find((item) => item.parentNode) || null;
        if (anchor?.parentNode) anchor.parentNode.insertBefore(header, anchor);
        else {
            const skipLink = document.querySelector(".skip-link, [data-skip-link], .advisory-skip-link");
            if (skipLink?.parentNode === document.body) skipLink.insertAdjacentElement("afterend", header);
            else document.body.insertBefore(header, document.body.firstChild);
        }
        oldHeaders.forEach((item) => { if (item !== header && item.parentNode) item.remove(); });
    }

    function placeFooter(footer) {
        const oldFooters = Array.from(document.querySelectorAll("[data-site-shell-footer], footer.footer, footer.site-footer"));
        const lastFooter = oldFooters.at(-1);
        if (lastFooter?.parentNode) lastFooter.parentNode.insertBefore(footer, lastFooter);
        else document.body.appendChild(footer);
        oldFooters.forEach((item) => { if (item !== footer && item.parentNode) item.remove(); });
    }

    function lockBodyScroll(locked) {
        document.documentElement.classList.toggle("site-nav-open", locked);
        document.body.classList.toggle("site-nav-open", locked);
    }

    function setBackgroundInert(locked, header) {
        Array.from(document.body.children).forEach((child) => {
            if (child === header || child.matches(".advisory-skip-link, .skip-link, [data-skip-link]")) return;
            if (locked) {
                child.dataset.siteShellWasInert = child.inert ? "true" : "false";
                child.inert = true;
            } else if (child.dataset.siteShellWasInert !== undefined) {
                child.inert = child.dataset.siteShellWasInert === "true";
                delete child.dataset.siteShellWasInert;
            }
        });
    }

    function bindHeaderInteractions(header) {
        const nav = header.querySelector(".site-nav-glass");
        const toggle = header.querySelector(".site-nav-toggle");
        const links = header.querySelector(".site-nav-links");
        const analyze = header.querySelector(".site-nav-analyze");
        const analyzeToggle = header.querySelector(".site-nav-analyze__toggle");
        const more = header.querySelector(".site-nav-more");
        const moreToggle = header.querySelector(".site-nav-more__toggle");
        const analyzePanel = header.querySelector("#siteAnalyzeMenu");
        const morePanel = header.querySelector("#siteMoreMenu");
        if (!nav || !toggle || !links || !analyze || !analyzeToggle || !more || !moreToggle || !analyzePanel || !morePanel) return;

        let previouslyFocused = null;
        const setDropdown = (container, button, panel, open) => {
            container.classList.toggle("is-open", open);
            button.setAttribute("aria-expanded", String(open));
            panel.hidden = !open;
        };
        const closeAnalyze = () => setDropdown(analyze, analyzeToggle, analyzePanel, false);
        const closeMore = () => setDropdown(more, moreToggle, morePanel, false);
        const closeDropdowns = () => { closeAnalyze(); closeMore(); };
        const closeMobileNav = (restoreFocus = false) => {
            const wasOpen = nav.classList.contains("is-open");
            nav.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Open navigation");
            lockBodyScroll(false);
            setBackgroundInert(false, header);
            closeDropdowns();
            if (restoreFocus && wasOpen && previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
        };
        const openMobileNav = () => {
            previouslyFocused = document.activeElement;
            nav.classList.add("is-open");
            toggle.setAttribute("aria-expanded", "true");
            toggle.setAttribute("aria-label", "Close navigation");
            lockBodyScroll(true);
            setBackgroundInert(true, header);
            window.requestAnimationFrame(() => links.querySelector("a, button")?.focus());
        };

        toggle.addEventListener("click", () => nav.classList.contains("is-open") ? closeMobileNav(true) : openMobileNav());
        analyzeToggle.addEventListener("click", (event) => {
            event.stopPropagation();
            const willOpen = !analyze.classList.contains("is-open");
            closeMore();
            setDropdown(analyze, analyzeToggle, analyzePanel, willOpen);
        });
        moreToggle.addEventListener("click", (event) => {
            event.stopPropagation();
            const willOpen = !more.classList.contains("is-open");
            closeAnalyze();
            setDropdown(more, moreToggle, morePanel, willOpen);
        });
        header.querySelectorAll(".site-brand-logo, .site-nav-links a").forEach((link) => link.addEventListener("click", () => closeMobileNav(false)));
        document.addEventListener("click", (event) => {
            if (!header.contains(event.target) && nav.classList.contains("is-open")) closeMobileNav(true);
            if (!analyze.contains(event.target)) closeAnalyze();
            if (!more.contains(event.target)) closeMore();
        });
        for (const [container, close] of [[analyze, closeAnalyze], [more, closeMore]]) {
            container.addEventListener("focusout", (event) => {
                if (event.relatedTarget && !container.contains(event.relatedTarget)) close();
            });
        }
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                if (analyze.classList.contains("is-open")) {
                    closeAnalyze();
                    analyzeToggle.focus();
                    event.preventDefault();
                } else if (more.classList.contains("is-open")) {
                    closeMore();
                    moreToggle.focus();
                    event.preventDefault();
                } else if (nav.classList.contains("is-open")) {
                    closeMobileNav(true);
                    event.preventDefault();
                }
                return;
            }
            if (event.key !== "Tab" || !nav.classList.contains("is-open") || !window.matchMedia("(max-width: 900px)").matches) return;
            const focusable = Array.from(header.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((element) => !element.closest("[hidden]") && element.offsetParent !== null);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable.at(-1);
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        });
        window.addEventListener("resize", () => {
            if (window.matchMedia("(min-width: 901px)").matches) closeMobileNav(false);
        });
    }

    function updatePageOffsets() {
        const header = document.querySelector("[data-site-shell-header]");
        if (!header) return;
        document.documentElement.style.setProperty("--site-shell-rendered-height", `${Math.ceil(header.getBoundingClientRect().height)}px`);
        /* The desktop header is now part of normal document flow. Keeping this
         * legacy offset at zero prevents older page styles from adding a second
         * header-sized top gap. */
        document.documentElement.style.setProperty("--site-shell-header-height", "0px");
    }

    function ensureLayeredDarkVersion(prefix) {
        const sharedStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find((item) => {
            const source = (item.getAttribute("href") || "").replace(/[?#].*$/, "");
            return /(?:^|\/)styles\.css$/.test(source);
        });
        if (sharedStyles) {
            const source = (sharedStyles.getAttribute("href") || withRoot(prefix, "styles.css")).replace(/[?#].*$/, "");
            sharedStyles.setAttribute("href", `${source}?v=${THEME_VERSION}`);
            sharedStyles.dataset.growwithhrThemeVersion = THEME_VERSION;
            return;
        }
        const directTheme = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find((item) => /(?:^|\/)css\/29-layered-dark\.css(?:[?#].*)?$/.test(item.getAttribute("href") || ""));
        if (directTheme) {
            const source = (directTheme.getAttribute("href") || withRoot(prefix, "css/29-layered-dark.css")).replace(/[?#].*$/, "");
            directTheme.setAttribute("href", `${source}?v=${THEME_VERSION}`);
            directTheme.dataset.growwithhrThemeVersion = THEME_VERSION;
        }
    }

    function ensurePolishStyles(prefix) {
        if (!document.querySelector("link[data-growwithhr-ui-polish]")) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = `${withRoot(prefix, "css/25-ui-polish.css")}?v=${THEME_VERSION}`;
            link.dataset.growwithhrUiPolish = "";
            document.head.appendChild(link);
        }
        if (!document.querySelector("link[data-growwithhr-home-navigation]")) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = `${withRoot(prefix, "css/31-home-navigation.css")}?v=${NAV_VERSION}`;
            link.dataset.growwithhrHomeNavigation = "";
            document.head.appendChild(link);
        }
    }

    function bootstrapProductPositioning(prefix) {
        if (window.GrowWithHRProductPositioning || document.querySelector("script[data-growwithhr-product-positioning]")) {
            window.GrowWithHRProductPositioning?.apply?.();
            return;
        }
        const script = document.createElement("script");
        script.src = withRoot(prefix, "js/product-positioning.js");
        script.dataset.growwithhrProductPositioning = "";
        script.addEventListener("load", () => window.GrowWithHRProductPositioning?.apply?.(), { once: true });
        document.body.appendChild(script);
    }

    function bootstrapHomepageIntelligenceGraph() {
        if (!document.getElementById("dnaCoreCanvas") || window.GrowWithHRIntelligenceCore?.ready) return;
        import("./intelligence-core.js").catch((error) => console.error("GrowWithHR homepage intelligence graph failed to initialize", error));
    }

    function bootstrapUiPolish() {
        import("./ui-polish.js").catch((error) => console.error("GrowWithHR UI polish failed to initialize", error));
    }

    function bootstrapCompanyIntelligence(prefix) {
        if (window.GrowWithHRCompanyIntelligence || document.querySelector("script[data-growwithhr-company-intelligence]")) return;
        const script = document.createElement("script");
        script.src = withRoot(prefix, "js/company-intelligence-orchestrator-v1.js");
        script.dataset.growwithhrCompanyIntelligence = "";
        document.body.appendChild(script);
    }

    function bootstrapProductMeasurement(prefix) {
        const path = window.location.pathname;
        const isReport = /\/(organization-structure-report|compliance-intelligence|analyze-company)\.html$/.test(path);
        const bootstrapFeedback = () => {
            if (!isReport) return;
            if (!document.querySelector("link[data-growwithhr-report-feedback]")) {
                const css = document.createElement("link");
                css.rel = "stylesheet";
                css.href = withRoot(prefix, "css/39-report-feedback.css");
                css.dataset.growwithhrReportFeedback = "";
                document.head.appendChild(css);
            }
            if (!document.querySelector("script[data-growwithhr-report-feedback]")) {
                const feedback = document.createElement("script");
                feedback.src = withRoot(prefix, "js/report-feedback.js");
                feedback.dataset.growwithhrReportFeedback = "";
                document.body.appendChild(feedback);
            }
        };
        if (window.GrowWithHRAnalytics) {
            bootstrapFeedback();
            return;
        }
        if (!document.querySelector("script[data-growwithhr-product-analytics]")) {
            const script = document.createElement("script");
            script.src = withRoot(prefix, "js/product-analytics.js");
            script.dataset.growwithhrProductAnalytics = "";
            script.addEventListener("load", bootstrapFeedback, { once: true });
            script.addEventListener("error", bootstrapFeedback, { once: true });
            document.body.appendChild(script);
        }
    }

    const SITE_HELP_VERSION = "20261207-brand-graphics";
    const SITE_HELP_PAGES = new Set([
        "index.html", "founder-toolkit.html", "sample-reports.html",
        "more-info.html", "official-resources.html"
    ]);

    function bootstrapPublicSiteHelp(prefix) {
        if (!SITE_HELP_PAGES.has(currentFileName()) ||
            document.body.hasAttribute("data-private-planning") ||
            document.querySelector("script[data-growwithhr-site-help]")) return;
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = withRoot(prefix, `css/site-help.css?v=${SITE_HELP_VERSION}`);
        const script = document.createElement("script");
        script.dataset.growwithhrSiteHelp = "";
        script.src = withRoot(prefix, `js/site-help.js?v=${SITE_HELP_VERSION}`);
        let stylesReady = false;
        let scriptReady = false;
        const mount = () => {
            if (stylesReady && scriptReady) window.GrowWithHRSiteHelp?.mount?.({ rootPrefix: prefix });
        };
        css.addEventListener("load", () => { stylesReady = true; mount(); }, { once: true });
        script.addEventListener("load", () => { scriptReady = true; mount(); }, { once: true });
        document.head.appendChild(css);
        document.head.appendChild(script);
    }

    function removeHomepageTriggerStrip() {
        document.querySelectorAll(".buyer-value-strip").forEach((item) => item.remove());
    }

    function renderSiteShell() {
        if (!document.body) return;
        const prefix = inferRootPrefix();
        const activeKey = inferActiveNav();
        ensureLayeredDarkVersion(prefix);
        const header = buildHeader(prefix, activeKey);
        const footer = buildFooter(prefix);
        removeHomepageTriggerStrip();
        placeHeader(header);
        placeFooter(footer);
        document.body.classList.add("has-site-shell");
        bindHeaderInteractions(header);
        ensurePolishStyles(prefix);
        bootstrapProductPositioning(prefix);
        updatePageOffsets();
        bootstrapHomepageIntelligenceGraph();
        bootstrapUiPolish();
        bootstrapCompanyIntelligence(prefix);
        bootstrapPublicSiteHelp(prefix);
        if (!document.body.hasAttribute("data-private-planning")) bootstrapProductMeasurement(prefix);
        if (currentFileName() === "index.html") {
            window.addEventListener("hashchange", () => {
                const onDemo = inferActiveNav() === "demo";
                const demoLink = header.querySelector('[data-nav-key="demo"]');
                const homeLink = header.querySelector(".site-brand-logo");
                demoLink.classList.toggle("is-active", onDemo);
                if (onDemo) {
                    demoLink.setAttribute("aria-current", "location");
                    homeLink.removeAttribute("aria-current");
                } else {
                    demoLink.removeAttribute("aria-current");
                    homeLink.setAttribute("aria-current", "page");
                }
            });
        }
        window.addEventListener("resize", updatePageOffsets);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", renderSiteShell, { once: true });
    } else {
        renderSiteShell();
    }
})(window, document);
