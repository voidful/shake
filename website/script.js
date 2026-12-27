const CATEGORY_COPY = {
    "純茶類": {
        description: "建立茶感基準最快的一類，適合確認你偏好焙火、花香、熟成還是清爽。"
    },
    "奶茶類": {
        description: "經典安全牌，茶與奶感比較直接，很多人的手搖記憶都從這裡開始。"
    },
    "鮮奶茶類": {
        description: "奶香更乾淨，也更能喝出茶底與奶體之間的平衡。"
    },
    "奶蓋茶類": {
        description: "上層厚、下層清，喝的是層次感與鹹甜平衡，不只是熱量更高而已。"
    },
    "果汁茶類": {
        description: "果香和茶味各有輕重，點季節品項前先確認供應。"
    },
    "特色招牌類": {
        description: "每家店最想被記住的代表作，也是理解品牌個性最有效的一區。"
    },
    "純植特調": {
        description: "想喝燕麥或豆香可以先從這類找起，成分須另向店家確認。"
    },
    "冰沙奶昔類": {
        description: "份量較少但個性鮮明，更接近甜點型飲料，而不是日常型手搖。"
    }
};

const $ = id => document.getElementById(id);
const number = n => n.toLocaleString("zh-TW");
const pageSize = 24;

function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

async function load(name) {
    const prefix = location.pathname.includes("/website/") ? "../data/" : "./data/";
    const response = await fetch(prefix + name + ".json");
    if (!response.ok) throw new Error(name);
    return response.json();
}

function start([raw, manual, refs]) {
    const rows = Catalog.build(raw, manual, refs);
    const seeds = rows.filter(d => d.seed);
    const fields = {
        q: $("search-bar"), brand: $("brand-filter"), category: $("category-filter"),
        budget: $("budget"), source: $("source"), region: $("region"), sort: $("sort-select"),
        sugar: $("sugar"), ice: $("ice"), exclude: $("exclude")
    };
    const grid = $("drinks-grid");
    const more = $("load-more");
    const dialog = $("receipt");
    const defaults = {};
    const buttons = new Map();
    let route = "all";
    let matches = [];
    let visible = 0;

    $("stat-brands").textContent = number(Object.keys(manual).length);
    $("stat-drinks").textContent = number(seeds.length);
    $("stat-links").textContent = number(seeds.filter(d => d.source).length);
    $("stat-prices").textContent = number(seeds.filter(d => d.source?.prices).length);
    $("data-updated").textContent = refs.checked;
    for (const key of ["brand", "category"]) {
        const values = [...new Set(rows.map(d => d[key]))].sort((a, b) => a.localeCompare(b, "zh-TW"));
        for (const value of values) fields[key].add(new Option(value, value));
    }
    for (const [id, region] of Object.entries(refs.regions)) fields.region.add(new Option(region, id));
    for (const [id, [title]] of Object.entries(Catalog.routes)) {
        const btn = el("button", "route-button", title);
        btn.dataset.route = id;
        btn.onclick = () => {
            route = id;
            update();
        };
        buttons.set(id, btn);
        $("finder-route-buttons").append(btn);
    }
    for (const [id, field] of Object.entries(fields)) {
        defaults[id] = field.type === "checkbox" ? false : field.value;
        field.addEventListener(field.tagName === "SELECT" ? "change" : "input", update);
    }

    function moveTo(id) {
        $(id).focus({preventScroll: true});
        $(id).scrollIntoView({block: "start"});
    }

    function restore(params) {
        const candidate = params.get("route");
        route = buttons.has(candidate) ? candidate : "all";
        for (const [id, field] of Object.entries(fields)) {
            const value = params.get(id);
            if (field.type === "checkbox") field.checked = value === "1";
            else if (id === "q") field.value = (value || "").slice(0, field.maxLength);
            else if (id === "budget") field.value = /^\d{1,4}$/.test(value) ? value : "";
            else field.value = [...field.options].some(o => o.value === value) ? value : defaults[id];
        }
        update();
    }

    function reset() {
        restore(new URLSearchParams());
        moveTo("search-bar");
    }
    $("clear-filters").onclick = reset;
    const links = [$("quick-results"), $("to-results")];
    function showResultAction(text) {
        for (const link of links) link.textContent = text;
    }
    for (const link of links) link.onclick = event => {
        event.preventDefault();
        moveTo("results");
    };
    fields.q.onkeydown = event => {
        if (!event.isComposing && event.key === "Enter") moveTo("results");
    };

    function update(event) {
        const budget = fields.budget;
        if (event?.isComposing && event.target === budget) return;
        if (/[０-９]/.test(budget.value)) {
            const caret = budget.selectionStart;
            budget.value = budget.value.replace(/[０-９]/g, digit => digit.normalize("NFKC"));
            budget.setSelectionRange(caret, caret);
        }
        const state = {route};
        const params = new URLSearchParams();
        const tags = [];
        if (route !== "all") {
            params.set("route", route);
            tags.push(Catalog.routes[route][0]);
        }
        for (const [id, button] of buttons) {
            button.setAttribute("aria-pressed", String(id === route));
            button.classList.toggle("is-active", id === route);
        }
        for (const [id, field] of Object.entries(fields)) {
            const value = field.type === "checkbox" ? field.checked : field.value;
            state[id] = value;
            if (value === defaults[id]) continue;
            params.set(id, id === "exclude" ? "1" : value);
            if (id === "exclude") tags.push("略過配料字樣");
            else if (id === "budget") tags.push(`預算 NT$${value}`);
            else tags.push(field.selectedOptions?.[0]?.text || value);
        }
        const query = params.size ? "?" + params : "";
        const hash = location.hash || (query ? "#finder" : "");
        if (location.search !== query) {
            history.replaceState(null, "", location.pathname + query + hash);
        }
        $("active-tags").replaceChildren(...tags.map(t => el("span", "", t)));
        const bad = !fields.budget.validity.valid;
        fields.budget.setAttribute("aria-invalid", String(bad));
        matches = bad ? [] : Catalog.find(rows, state);
        visible = 0;
        grid.replaceChildren();
        $("results-helper").textContent = state.source === "all"
            ? "含程式組合，標示「模擬」者僅供示範，無法建立點單。"
            : "牌價按地區顯示。一般估價與估計熱量來自舊資料，不隨點單調整。";
        showResultAction(bad ? "預算請填 0–9999 整數" : `看 ${number(matches.length)} 杯 ↓`);
        if (!matches.length) {
            const areas = bad ? [] : Catalog.matchingRegions(rows, state, refs.regions);
            if (areas.length) {
                showResultAction(`查看 ${areas.length} 個符合預算的地區 ↓`);
                $("results-count").textContent = state.region
                    ? "所選地區沒有符合的飲料。其他地區有符合預算的牌價，請選實際購買地區。"
                    : "各區價格不同，未選地區時依最高價篩選。請選符合預算的購買地區。";
                for (const region of areas) {
                    const view = el("button", "button button-primary", "查看" + refs.regions[region]);
                    view.onclick = () => {
                        fields.region.value = region;
                        update();
                        moveTo("results");
                    };
                    grid.append(view);
                }
            } else {
                $("results-count").textContent = bad ? "預算請填 0–9999 的整數。"
                    : "找不到符合條件的飲料，試試放寬預算或改選手錄品項。";
            }
            const again = el("button", "button button-secondary", "重設並重新搜尋");
            again.onclick = reset;
            grid.append(again);
            more.hidden = true;
            return;
        }
        nextPage();
    }

    function nextPage() {
        const old = visible;
        visible = Math.min(matches.length, old + pageSize);
        for (const drink of matches.slice(old, visible)) grid.append(card(drink));
        $("results-count").textContent = `共 ${number(matches.length)} 杯 · 已顯示 ${number(visible)} 杯`;
        more.hidden = visible === matches.length;
        if (old) grid.children[old].focus();
    }
    more.onclick = nextPage;

    function card(d) {
        const article = el("article", "drink-card", "");
        article.tabIndex = -1;
        article.dataset.max = d.max;
        const top = el("div", "drink-card-top", "");
        top.append(el("span", "brand-badge", d.brand), el("span", "drink-tag", d.category));
        const cost = Catalog.priceText(d, refs.regions, fields.region.value);
        const head = el("h3", "", d.name);
        head.append(el("small", "", " " + d.size));
        article.append(top, head, el("strong", "price", cost));
        const note = d.source?.standardKcal != null ? `官網標準杯 ${d.source.standardKcal} kcal` :
            `${d.seed ? "手錄" : "模擬"} · 尚未核對標準熱量`;
        article.append(el("p", "drink-note", note));
        if (d.source) {
            const kind = {secondary: "第三方品名", news: "品牌公告", official: "官網品名"}[d.source.type];
            const link = el("a", "reference", `${kind} ↗ · ${refs.checked}`);
            link.href = d.source.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.setAttribute("aria-label", `${d.brand} ${d.name} ${kind}，在新分頁開啟`);
            article.append(link);
            if (d.source.note) article.append(el("p", "drink-note", d.source.note));
        } else {
            article.append(el("p", "drink-note", d.seed ? "無品名來源，請先確認是否販售。" : "模擬組合，無門市資料。"));
        }
        const detail = el("details", "legacy", "");
        detail.append(el("summary", "", "原資料估計熱量"),
            el("p", "", `正常糖 ${d.calories_normal} / 無糖 ${d.calories_nosugar} kcal。僅供排序，無法推算客製杯。`));
        if (d.seed) {
            const order = el("button", "button button-secondary order", "建立點單");
            order.setAttribute("aria-label", `建立點單 · ${d.brand} ${d.name} ${d.size}`);
            order.onclick = () => {
                $("copy-status").textContent = "";
                $("draft").value = `${d.brand} ${d.name} ${d.size} 一杯\n${fields.sugar.value}、${fields.ice.value}，不另加料\n${cost}，請確認售價與能否調整。`;
                dialog.showModal();
                $("draft").focus();
            };
            article.append(order);
        }
        article.append(detail);
        return article;
    }

    dialog.addEventListener("keydown", event => {
        if (event.key !== "Tab" || event.ctrlKey || event.metaKey || event.altKey) return;
        const first = $("draft");
        const last = dialog.querySelector(".text-button");
        if (event.target !== (event.shiftKey ? first : last)) return;
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    });

    $("copy").onclick = async () => {
        try {
            await navigator.clipboard.writeText($("draft").value);
            $("copy-status").textContent = "已複製點單。";
        } catch {
            $("draft").focus();
            $("draft").select();
            $("copy-status").textContent = "無法存取剪貼簿，已選取文字，請手動複製。";
        }
    };

    for (const [category, info] of Object.entries(CATEGORY_COPY)) {
        const count = seeds.filter(d => d.category === category).length;
        if (!count) continue;
        const btn = el("button", "atlas-card", "");
        btn.dataset.categoryJump = category;
        btn.append(el("strong", "", category + " · " + count + " 杯"), el("p", "", info.description),
            el("span", "drink-tag", "看這一類 →"));
        btn.onclick = () => {
            restore(new URLSearchParams({category}));
            moveTo("results");
        };
        $("category-grid").append(btn);
    }
    window.addEventListener("popstate", () => restore(new URLSearchParams(location.search)));
    restore(new URLSearchParams(location.search));
    if (location.hash === "#finder" || location.hash === "#results") moveTo(location.hash.slice(1));
}

Promise.all(["drink-database", "finder-index", "menu-sources"].map(load)).then(start).catch(() => {
    $("results-count").textContent = "載入失敗，請檢查網路或從專案根目錄啟動 HTTP 伺服器。";
    for (const id of ["quick-results", "to-results"]) {
        const link = $(id);
        link.textContent = "重新載入";
        link.href = location.href;
        link.onclick = event => {
            event.preventDefault();
            location.reload();
        };
    }
});
