"""Index the generator's explicit menu entries without importing or running it."""
import argparse
import ast
import datetime
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'


def read_json(name):
    return json.loads((DATA / name).read_text(encoding='utf-8'))


def build():
    tree = ast.parse((ROOT / 'scripts/generate_all_drinks.py').read_text(encoding='utf-8'))
    definitions = [node.value for node in tree.body if isinstance(node, ast.Assign)
                   and getattr(node.targets[0], 'id', None) == 'manual_menus']
    menu, = map(ast.literal_eval, definitions)
    raw = read_json('drink-database.json')
    if set(menu) != {b['name'] for b in raw['brands']}:
        raise ValueError('Generator and database have different brands')
    for brand in raw['brands']:
        items = menu[brand['name']]
        if brand['items'][:len(items)] != items:
            raise ValueError(f"Menu differs from raw data for {brand['name']}")

    index = {b: [[i['name'], i['size']] for i in items] for b, items in menu.items()}
    sources = read_json('menu-sources.json')
    datetime.date.fromisoformat(sources['checked'])
    seen = set()
    for group in sources['sources']:
        url = urlsplit(group['url'])
        if url.scheme != 'https' or not url.hostname:
            raise ValueError('Each source must have an HTTPS link')
        for name, details in group['items'].items():
            brand = group['brand']
            matches = [size for title, size in index[brand] if title == name]
            if len(matches) != 1 or (brand, name) in seen:
                raise ValueError(f'Missing or ambiguous source for {brand} {name}')
            seen.add((brand, name))
            if any(field in details for field in ('standardKcal', 'prices', 'quotedRange')):
                if details['size'] != matches[0]:
                    raise ValueError(f'Size mismatch for {name}')
            if 'quotedRange' in details:
                low, high = details['quotedRange']
                if not 0 < low <= high or group['type'] != 'secondary':
                    raise ValueError(f'Invalid reference range for {name}')
            if 'prices' in details:
                prices = details['prices']
                if set(prices) != set(sources['regions']) or min(prices.values()) <= 0:
                    raise ValueError(f'Incomplete prices for {name}')
    print(f"{len(index)} brand names, {sum(map(len, index.values()))} seeds, {len(seen)} links")
    return '{\n' + ',\n'.join(
        '  ' + json.dumps(brand, ensure_ascii=False) + ': ' + json.dumps(items, ensure_ascii=False)
        for brand, items in index.items()
    ) + '\n}\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail on a stale index, write nothing')
    args = parser.parse_args()
    result = build()
    target = DATA / 'finder-index.json'
    if args.check:
        if result != target.read_text(encoding='utf-8'):
            raise SystemExit('Index is stale. Run python3 scripts/build_finder.py')
    else:
        target.write_text(result, encoding='utf-8')
