// Pure query logic shared by the web page and the offline CLI.
const Catalog = (() => {
    const toppings = /珍珠|珍波|波霸|椰果|粉角|粉粿|粉圓|布丁|愛玉|蘆薈|仙草|寒天|白玉|蒟蒻|芋圓|草仔粿|凍|奶蓋|波波|雙響炮|三兄弟/;
    const routes = {
        all: ["全部", () => true],
        tea: ["茶感派", d => d.category === "純茶類" ||
            (d.category === "特色招牌類" && !/奶|拿鐵|那堤|歐蕾|豆漿/.test(d.name))],
        milk: ["奶香派", d => /奶|純植/.test(d.category) || /奶|拿鐵|那堤|歐蕾/.test(d.name)],
        fruit: ["果茶派", d => /果/.test(d.category)],
        chewy: ["咀嚼控", d => toppings.test(d.name)],
        light: ["無糖估計 ≤ 120 kcal", d => d.calories_nosugar <= 120],
        budget: ["50 元內", d => d.max <= 50]
    };
    const normal = value => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

    function build(raw, manual, sources) {
        const index = new Map();
        const references = new Map();
        for (const {brand, url, items, type = "official"} of sources.sources) {
            if (new URL(url).protocol !== "https:") throw new Error("來源網址格式錯誤");
            for (const [name, fields] of Object.entries(items)) {
                references.set(JSON.stringify([brand, name]), {url, type, ...fields});
            }
        }
        for (const {name: brand, style, items} of raw.brands) {
            for (const item of items) {
                const {name, size, price} = item;
                const id = JSON.stringify([brand, name, size]);
                const prior = index.get(id);
                if (prior) {
                    for (const field of ["price", "calories_normal", "calories_nosugar"]) {
                        prior[field] = Math.max(prior[field], item[field]);
                    }
                    prior.low = Math.min(prior.low, price);
                    continue;
                }
                const seed = manual[brand].some(([n, s]) => n === name && s === size);
                const source = seed && references.get(JSON.stringify([brand, name]));
                if (source?.size && source.size !== size) throw new Error("杯型不符");
                index.set(id, {
                    ...item, brand, style, seed, source, low: price,
                    search: [brand, name, item.category, style].map(normal)
                });
            }
        }
        return [...index.values()];
    }

    function priced(row, region) {
        const prices = row.source?.prices;
        if (row.source?.quotedRange) {
            const [min, max] = row.source.quotedRange;
            return {...row, min, max};
        }
        if (!prices) return {...row, min: row.low, max: row.price};
        const values = Object.hasOwn(prices, region) ? [prices[region]] : Object.values(prices);
        return {...row, min: Math.min(...values), max: Math.max(...values)};
    }

    function find(catalog, options = {}) {
        const {route = "all", source = "manual", q = "", brand = "ALL", category = "ALL",
            budget = "", region = "", sort = "recommended", exclude = false} = options;
        const terms = q.trim().split(/\s+/).map(normal);
        const rows = [];
        for (const row of catalog) {
            if ((source !== "all" && !row.seed) ||
                (source === "linked" && !row.source) ||
                (source === "priced" && !row.source?.prices) ||
                (brand !== "ALL" && brand !== row.brand) ||
                (category !== "ALL" && category !== row.category) ||
                (exclude && toppings.test(row.name)) ||
                !terms.every(term => row.search.some(part => part.includes(term)))) continue;
            // For “可不可 熟成紅茶”, require a hit outside the brand and its
            // slogan, both of which contain the whole requested drink name.
            if (terms.length > 1 && !terms.some(t => row.search[1].includes(t) || row.search[2].includes(t))) continue;
            const d = priced(row, region);
            if ((budget === "" || d.max <= Number(budget)) && routes[route][1](d)) rows.push(d);
        }
        const rank = d => d.source?.prices ? 0 : d.source ? 1 : d.seed ? 2 : 3;
        const byPrice = (a, b) => a.max - b.max || a.min - b.min;
        return rows.sort({
            "price-asc": byPrice,
            "price-desc": (a, b) => byPrice(b, a),
            "nosugar-asc": (a, b) => a.calories_nosugar - b.calories_nosugar,
            "normal-desc": (a, b) => b.calories_normal - a.calories_normal,
            recommended: (a, b) => rank(a) - rank(b) || byPrice(a, b)
        }[sort]);
    }

    // An unselected region uses the highest listed price. Only suggest a
    // location when a price for that exact location survives all filters.
    function matchingRegions(catalog, options, regions) {
        if (options.budget === "" && options.route !== "budget") return [];
        return Object.keys(regions).filter(region => region !== options.region &&
            find(catalog, {...options, region}).some(d =>
                d.source?.prices && Object.hasOwn(d.source.prices, region)));
    }

    function priceText(d, regions, region) {
        const amount = d.min === d.max ? d.min : d.min + "–" + d.max;
        const label = d.source?.prices ? (regions[region] || "各區") + "牌價" :
            d.source?.quotedRange ? "第三方估價" : "估價";
        return `${label} NT$${amount}`;
    }

    return {routes, toppings, build, find, matchingRegions, priceText};
})();
if (typeof module !== "undefined") module.exports = Catalog;
