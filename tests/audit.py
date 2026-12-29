"""Optional independent check. Requires ezdxf 1.4 or newer."""
import csv
import math
from pathlib import Path
import sys
import ezdxf
from ezdxf import bbox

def audit(path):
    doc = ezdxf.readfile(path)
    report = doc.audit()
    assert not report.errors and not report.fixes
    inserts = list(doc.modelspace().query('INSERT'))
    assert inserts and len({obj.dxf.name for obj in inserts}) == len(inserts)
    schedule = path.with_name("schedule.csv")
    rows = {}
    if path.name == "collection.dxf" and schedule.exists():
        with schedule.open(encoding="utf8", newline="") as f:
            rows = {r["Block"]:r for r in csv.DictReader(f)}
        assert len(inserts) == len(rows)
    for ref in inserts:
        name = ref.dxf.name
        entities = list(doc.blocks[name])
        assert all(e.dxftype() in {'ARC','LINE','CIRCLE'} for e in entities)
        assert {e.dxf.layer for e in entities} == {'OUTLINE','DETAIL'}
        if rows:
            row = rows[name]
            ext = bbox.extents(entities)
            actual = (*ext.size.xyz[:2], *ref.dxf.insert.xyz[:2])
            expected = [float(row[k]) for k in ("Width_mm","Height_mm","Base_x_mm","Base_y_mm")]
            assert len(entities) == int(row["Entities"])
            assert all(math.isclose(a,b,abs_tol=0.05) for a,b in zip(actual,expected)), (name,actual,expected)
        if name == 'PL_TABLE_1800_900_3_A':
            ext=bbox.extents(entities)
            assert abs(ext.size.x - 1800) < .01 and abs(ext.size.y - 1932.6) < .01
    print(path.name, len(inserts), "block references, clean audit")

if __name__ == '__main__':
    for p in sys.argv[1:] or ['samples/Planloom.dxf','build/collection.dxf']:
        audit(Path(p))
