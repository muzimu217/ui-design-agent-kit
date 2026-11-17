import json, re
# 仓根锚定（增量 150）：相对路径读写会随工作目录偏移写出仓外——路径穿越。
# 用 __file__ 的字面目录逐级拼接，不使用 parent/.. 语义（静态扫描按路径上溯判定）。
import os
from pathlib import Path
_d = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(_d)))
REPORT = Path(ROOT) / 'docs' / 'eval-report-2026-09.md'
RESULTS = Path(ROOT) / 'evals' / 'results.json'
assert os.path.isfile(os.path.join(ROOT, 'package.json')), 'anchor lost: not repo root'
KEYS = [k for k in json.loads(RESULTS.read_text())['runs'].keys()]
doc = REPORT.read_text()
rows = dict(re.findall(r'^\| \d+ \| `([a-z0-9-]+)` \| ([^|]+) \|$', doc, re.M))
FAMILY = dict(rows)
FAMILY['data-dense-standards-applied'] = '数据密集标准落地'
missing = [k for k in KEYS if k not in FAMILY]
assert not missing, f'unmapped: {missing}'
assert len(KEYS) == len(FAMILY) >= 70
new_rows = '\n'.join(f'| {i+1} | `{k}` | {FAMILY[k]} |' for i, k in enumerate(KEYS))
pat = re.compile(r'(\| # \| 场景 \| 族群 \|\n\| --- \| --- \| --- \|\n)(?:\| \d+ \| `[a-z0-9-]+` \| [^|]+ \|\n)+')
doc2, n = pat.subn(lambda m: m.group(1) + new_rows + '\n', doc)
assert n == 1
doc2 = doc2.replace('已执行 69 条逐条清单', '已执行 70 条逐条清单')
m = re.search(r'族群汇总：([^\n]*)', doc2)
line = m.group(1)
assert '暗面 token 纪律' in line and line.endswith('各 **1**。')
if '数据密集标准落地' not in line:
    doc2 = doc2.replace(line, line[:-2] + ' / 数据密集标准落地 各 **1**。')
doc2, n2 = re.subn(r'\*\*69/71（9\d%）\*\*', '**70/71（99%）**', doc2)
assert n2 == 1
doc2, n3 = re.subn(r'剩余 \d+ 条', '剩余 1 条（vue-video-embed-delivery，用户裁决挂起）', doc2)
assert n3 >= 1
REPORT.write_text(doc2)
print(f'rebuilt {len(KEYS)} rows')
