"""Validate the editorial snapshot and build the self-contained, offline site."""
import argparse
import json
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]

def read(path):
    return (ROOT / path).read_text(encoding="utf-8")

def validate(companies, selection):
    assert len(companies) == len({c["id"] for c in companies}) == 30
    assert all(c["valuation"]["value"] > 0 for c in companies)
    assert [c["valuation"]["value"] for c in companies] == sorted(
        (c["valuation"]["value"] for c in companies), reverse=True)
    for company in companies:
        assert len(company["history"]) >= 3 and company["test"] and company["thesis"]
        assert company["sources"] and all(s["url"].startswith("https://") for s in company["sources"])
        price = company["valuation"]
        assert price["date"] <= selection["edition"] and urlparse(price["url"]).scheme == "https"
        if company["private"]:
            assert price["alternative"]["date"] < price["date"]
        f = company["financials"]
        dates = [r["end"] for r in f["annual"]]
        assert dates and dates == sorted(set(dates)), company["id"]
        for row in f["annual"] + ([f["recent"]] if f["recent"] else []):
            assert date.fromisoformat(row["start"]) < date.fromisoformat(row["end"])
            assert row["end"] <= selection["edition"] and row["sources"]
            assert row["revenue"] is None or row["revenue"] > 0

def build(check):
    companies = json.loads(read("data/companies.json"))
    selection = json.loads(read("data/selection.json"))
    validate(companies, selection)
    payload = json.dumps(dict(companies=companies, selection=selection), ensure_ascii=False,
                         separators=(",", ":")).replace("<", r"\u003c")
    site = read("web/shell.html").replace("/*STYLE*/", read("web/style.css"))
    site = site.replace("/*DATA*/", payload).replace("/*SCRIPT*/", read("web/app.js"))
    if check:
        if site != read("index.html"):
            raise SystemExit("index.html is stale. Run python3 scripts/build.py")
    else:
        (ROOT / "index.html").write_text(site, encoding="utf-8")
    print(f"{len(companies)} companies; {sum(len(c['history']) for c in companies)} historical stages")

if __name__ == "__main__":
    flags = argparse.ArgumentParser()
    flags.add_argument("--check", action="store_true")
    build(flags.parse_args().check)
