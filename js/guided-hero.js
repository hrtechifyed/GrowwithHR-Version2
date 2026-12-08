(() => {
    "use strict";

    const hero = document.querySelector("[data-guided-hero]");
    if (!hero) return;
    const group = hero.querySelector(".guided-hero-tabs");
    if (!group) return;
    const tabs = Array.from(group.querySelectorAll("button[data-controls]"));
    const panels = tabs.map(tab => document.getElementById(tab.dataset.controls));
    if (tabs.length === 0 || panels.some(panel => !panel || !hero.contains(panel))) return;

    function select(index, focus) {
        for (const [i, tab] of tabs.entries()) {
            const active = index === i;
            tab.setAttribute("aria-selected", String(active));
            tab.tabIndex = active ? 0 : -1;
            panels[i].hidden = !active;
        }
        if (focus) tabs[index].focus();
    }

    group.setAttribute("role", "tablist");
    tabs.forEach((tab, index) => {
        const panel = panels[index];
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", panel.id);
        panel.setAttribute("role", "tabpanel");
        panel.tabIndex = 0;
        panel.setAttribute("aria-labelledby", tab.id);
        tab.addEventListener("click", () => select(index, false));
        tab.addEventListener("keydown", event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            let next;
            switch (event.key) {
                case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
                case "ArrowRight": next = (index + 1) % tabs.length; break;
                case "Home": next = 0; break;
                case "End": next = tabs.length - 1; break;
                default: return;
            }
            event.preventDefault();
            select(next, true);
        });
    });
    const demoIndex = tabs.findIndex(tab => tab.dataset.controls === "guided-founder");
    const isDemoHash = () => window.location.hash === "#founder-decision-demo";
    select(demoIndex >= 0 && isDemoHash() ? demoIndex : 0, false);
    window.addEventListener("hashchange", () => {
        if (demoIndex >= 0 && isDemoHash()) select(demoIndex, false);
        else if (window.location.hash === "#home" || !window.location.hash) select(0, false);
    });
    group.hidden = false;

    // Don't spend the entrance offscreen on narrow phones. The sample stays
    // readable when scripting or IntersectionObserver is unavailable.
    const compare = hero.querySelector(".guided-preview-options");
    if (compare && "IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .25)) return;
            compare.closest(".guided-hero-panel").dataset.previewRevealed = "true";
            observer.disconnect();
        }, { threshold: .25 });
        observer.observe(compare);
    }
})();
