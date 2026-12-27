#!/usr/bin/env node
// Use only the indexed seed drinks. Generated combinations are web demos.
const Catalog = require("../website/catalog");
const sources = require("../data/menu-sources.json");
const {parseArgs} = require("node:util");

function query() {
    const {values: v, positionals} = parseArgs({allowPositionals: true, options: {
        help: {type: "boolean"}, region: {type: "string"}, budget: {type: "string"},
        source: {type: "string", default: "manual"}, exclude: {type: "boolean"},
        route: {type: "string", default: "all"}, limit: {type: "string", default: "5"}
    }});
    if (v.help) {
        console.log("node scripts/find.js [關鍵字 ...] [--budget 元] [--source manual|linked|priced] [--region 地區] [--exclude] [--route 路線] [--limit 5]");
        console.log("地區", Object.values(sources.regions).join(" / "));
        console.log("路線", Object.keys(Catalog.routes).join(" / "));
        console.log("預算比對價格上限，--exclude 略過品名含常見配料字樣的品項。");
        return;
    }
    const region = Object.keys(sources.regions).find(id => sources.regions[id] === v.region);
    if (v.region != null && !region) throw new Error("未知地區");
    if (!["manual", "linked", "priced"].includes(v.source)) throw new Error("未知來源");
    if (!Object.hasOwn(Catalog.routes, v.route)) throw new Error("未知路線");
    if (v.budget != null && !/^\d{1,4}$/.test(v.budget)) throw new Error("預算請填 0–9999 整數");
    if (!/^[1-9]\d?$/.test(v.limit)) throw new Error("筆數請填 1–99");
    const db = Catalog.build(require("../data/drink-database.json"), require("../data/finder-index.json"), sources);
    const rows = Catalog.find(db, {...v, q: positionals.join(" "), region});
    const matches = rows.slice(0, Number(v.limit)).map(d => ({
        brand: d.brand, name: d.name, size: d.size, category: d.category,
        price: Catalog.priceText(d, sources.regions, region),
        source: d.source ? {url: d.source.url, type: d.source.type, checked: sources.checked,
            standardKcal: d.source.standardKcal, note: d.source.note} : null
    }));
    console.log(JSON.stringify({total: rows.length, matches, note: "供應、配方和價格請以門市為準。"}, null, 2));
}
try {
    query();
} catch (err) {
    console.error(err.message, "請參閱 --help");
    process.exitCode = 2;
}
