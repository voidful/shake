const test = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const C = require("../website/catalog");
const sources = require("../data/menu-sources.json");
const raw = require("../data/drink-database.json");
const manual = require("../data/finder-index.json");
const rows = C.build(raw, manual, sources);
const find = opts => C.find(rows, opts);

test("distinguishes seeds, links, regional prices and combinations", () => {
    assert.equal(Object.keys(manual).length, 242);
    assert.equal(rows.length, 12967);
    assert.equal(find().length, 966);
    assert.equal(find({source: "linked"}).length, 23);
    assert.equal(find({source: "priced"}).length, 4);
    assert.ok(find().every(row => row.seed));
    assert.ok(find({source: "all"}).filter(row => !row.seed).every(row => !row.source));
});

test("a brand containing a menu name cannot match every drink", () => {
    const hits = find({q: "可不可 熟成紅茶"});
    assert.deepEqual(hits.map(d => d.name), ["熟成紅茶"]);
    assert.equal(find({q: "０５嵐"}).length, 0);
    assert.equal(find({q: "５０嵐 四季春"}).length, 1);
});

test("cap uses the highest applicable price and includes an exact tie", () => {
    const options = {q: "可不可 熟成紅茶", budget: 40};
    assert.equal(find(options).length, 0);
    for (const [region, max] of Object.entries({taipei_keelung_outlying: 40, other_regions: 35, department_store: 50})) {
        assert.equal(find({...options, region, budget: max})[0].max, max);
        assert.equal(find({...options, region, budget: max - 1}).length, 0);
    }
    assert.ok(find({route: "budget"}).every(d => d.max <= 50));
    assert.equal(find({budget: 0}).length, 0);
});

test("name evidence does not imply an official price", () => {
    const [tea] = find({q: "先喝道 四季春"});
    assert.equal(tea.source.standardKcal, 182);
    assert.match(C.priceText(tea, sources.regions), /估價/);
    assert.equal(find({q: "先喝道", source: "priced"}).length, 0);
});

test("aliases, topping exclusions and third-party prices stay consistent", () => {
    const opts = {route: "chewy", q: "50嵐 1號"};
    const [cup] = find(opts);
    assert.match(C.priceText(cup, sources.regions), /第三方估價 NT\$45–50/);
    assert.equal(find({...opts, budget: 49}).length, 0);
    assert.equal(find({...opts, exclude: true}).length, 0);
    assert.ok(find({q: "金萱珍波粉", route: "chewy"}).length);
});

test("merged estimates keep the high end for sorting and filters", () => {
    const opts = {q: "康青龍 青龍茶王紅茶", source: "all"};
    const [cup] = find(opts);
    assert.deepEqual([cup.min, cup.max], [60, 70]);
    assert.equal(find({...opts, budget: 69}).length, 0);
    const sorted = find({sort: "price-asc"});
    assert.ok(sorted.every((d, i) => !i || sorted[i - 1].max <= d.max));
});

test("CLI returns JSON, an honest empty result, or a nonzero usage error", () => {
    const cli = (...args) => spawnSync(process.execPath, [require.resolve("../scripts/find"), ...args], {encoding: "utf8"});
    assert.equal(JSON.parse(cli("熟成紅茶", "--source", "priced", "--budget", "34").stdout).total, 0);
    assert.equal(JSON.parse(cli("可不可", "熟成紅茶", "--region", "其他地區").stdout).matches[0].price, "其他地區牌價 NT$35");
    assert.equal(cli("--region", "unknown").status, 2);
    assert.equal(cli("--budget", "-2").status, 2);
});

test("zero results can point to exact regional prices without overriding the budget", () => {
    const options = {source: "priced", q: "可不可 熟成紅茶", budget: "40", region: ""};
    const areas = extra => C.matchingRegions(rows, {...options, ...extra}, sources.regions);
    assert.equal(find(options).length, 0);
    assert.deepEqual(areas(), ["taipei_keelung_outlying", "other_regions"]);
    assert.deepEqual(areas({budget: "39", region: "taipei_keelung_outlying"}), ["other_regions"]);
    assert.deepEqual(areas({budget: "34"}), []);
    assert.deepEqual(areas({route: "chewy"}), []);
    assert.deepEqual(areas({brand: "50嵐"}), []);
    assert.equal(options.region, "");
});
