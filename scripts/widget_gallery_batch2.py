"""Second native-screen gallery batch, deterministic normalized UI responses."""
G = 10**9
A = "2026-12-31T22:00:00Z"
MS = 1798790400000


def row(ident, **kwargs):
    return {"id": ident, **kwargs}


def field(label, value, unit="number"):
    return {"label": label, "value": value, "unit": unit}


def scalar(label, value):
    return {"id": label, "kind": label, "fields": [field(label, value)]}


def metric(name, value, fmt="number"):
    return {"name": name, "value": value, "format": fmt}


def netmetric(key, value):
    return {"id": key, "key": key, "value": value}


def opssection(ident, *rows):
    return {"id": ident, "rows": list(rows)}


def mediasection(title, metrics=(), rows=()):
    return {"title": title, "metrics": list(metrics), "rows": list(rows)}


# TrueNAS's expanded component uses the compact proxy's mapped disk list.
TYPES = {
    "TrueNAS": {
        "type": "truenas", "icon": "truenas", "options": {"version": 2},
        "compact": {"alerts": {"pending": 1}, "status": {"loadavg": [0.65, 0.8, 1.1], "uptime_seconds": 1728000}},
        "detail_proxy": {"disks": [
            {"name": "disk-1", "model": "Demo HDD", "type": "HDD", "size": 4_000*G},
            {"name": "disk-2", "model": "Demo SSD", "type": "SSD", "size": 1000*G},
        ]},
        "expected": ["Drives", "Dyski"],
    },
    "Komga": {
        "type": "komga", "icon": "komga", "options": {"showCount": 3,
            "mediaDetails": "ext_readingSummary,ext_readingLibraries,ext_readingUnavailable,ext_readingNamedLibraries,ext_readingRecentSeries,ext_readingRecentBooks,ext_readingBooks,ext_readingPages,ext_readingSize"},
        "compact": {"": {"libraries": [{}, {}, {}], "series": {"totalElements": 75}, "books": {"totalElements": 429}}},
        "extended": {"sections": [
            mediasection("ext_readingSummary", [metric("ext_readingLibraries", 3), metric("ext_readingUnavailable", 1)]),
            mediasection("ext_readingNamedLibraries", rows=[row(0, name="Library A", dot="good"), row(1, name="Library B", dot="bad")]),
            mediasection("ext_readingRecentSeries", rows=[row(0, name="Sample series A", metrics=[metric("ext_readingBooks", 8)])]),
            mediasection("ext_readingRecentBooks", rows=[row(0, name="Sample book B", metrics=[metric("ext_readingPages", 240), metric("ext_readingSize", 50_000_000, "bytes")])]),
        ]},
        "expected": ["Library overview", "Przegląd biblioteki"],
    },
    "RomM": {
        "type": "romm", "icon": "romm", "options": {"showCount": 3},
        "compact": {"statistics": {"PLATFORMS": 3, "ROMS": 85, "SAVES": 12, "STATES": 8, "SCREENSHOTS": 6, "TOTAL_FILESIZE_BYTES": 54*G}},
        "extended": {"sections": [
            mediasection("ext_readingSummary", [metric("romm.platforms", 3), metric("romm.totalRoms", 85), metric("romm.screenshots", 6), metric("romm.totalfilesize", 54*G, "bytes")]),
            mediasection("ext_readingGamePlatforms", rows=[
                row(0, name=None, nameKey="ext_readingPlatformNumber", number=1, metrics=[metric("ext_readingGameCount", 50), metric("ext_readingFirmware", 2), metric("ext_readingSize", 31*G, "bytes")]),
                row(1, name=None, nameKey="ext_readingPlatformNumber", number=2, metrics=[metric("ext_readingGameCount", 35), metric("ext_readingFirmware", 0), metric("ext_readingSize", 23*G, "bytes")]),
            ]),
        ]},
        "expected": ["Game platforms", "Platformy gier"],
    },
    "UptimeRobot": {
        "type": "uptimerobot", "icon": "uptimerobot", "options": {"opsDetails": "status,uptime,logs,response", "opsLimit": 2},
        "compact": {"getmonitors": {"pagination": {"total": 2}, "monitors": [{"status": 2}, {"status": 9}]}},
        "extended": {"sections": [opssection("monitors",
            row(0, kind="monitor", status="up", fields=[field("uptime1", 100, "percent"), field("uptime7", 99.94, "percent"), field("uptime30", 99.96, "percent")],
                samples=[{"at": MS+i*900_000, "value": value} for i, value in enumerate([20, 25, 16, 29, 22])], logs=[]),
            row(1, kind="monitor", status="down", fields=[field("uptime1", 98.8, "percent"), field("uptime7", 99.1, "percent"), field("uptime30", 99.5, "percent")],
                samples=[], logs=[{"at": MS, "state": "down", "duration": 45}]),
        )]},
        "expected": ["Monitors", "Monitory"],
    },
    "Komodo": {
        "type": "komodo", "icon": "komodo", "options": {"showSummary": True, "opsDetails": "servers,stacks,containers,stateCounts,serverList,stackList", "opsLimit": 3},
        "compact": {"servers": {"healthy": 2, "total": 3}, "stacks": {"running": 5, "total": 6}, "containers": {"running": 12, "total": 14}},
        "extended": {"sections": [
            opssection("servers", scalar("total", 3), scalar("healthy", 2), scalar("unhealthy", 1)),
            opssection("stacks", scalar("total", 6), scalar("running", 5), scalar("down", 1)),
            opssection("containers", scalar("total", 14), scalar("running", 12), scalar("stopped", 2)),
            opssection("serverList", row(0, kind="server", status="healthy", fields=[]), row(1, kind="server", status="down", fields=[])),
            opssection("stackList", row(0, kind="stack", status="running", fields=[]), row(1, kind="stack", status="down", fields=[])),
        ]},
        "expected": ["Servers", "Serwery"],
    },
    "CrowdSec": {
        "type": "crowdsec", "icon": "crowdsec", "options": {"networkRowCount": 3},
        "compact": {"alerts": [{}, {}, {}, {}], "bans": [{}, {}]},
        "extended": {"sections": {
            "networkAlertSummary": [netmetric("networkAlertsReturned", 4), netmetric("networkSimulatedAlerts", 0), netmetric("networkAlertEvents", 18)],
            "networkAlertScenarios": [row(0, publicName="crowdsecurity/ssh-bf", value=3), row(1, publicName="crowdsecurity/http-probing", value=1)],
        }},
        "expected": ["Alerts in last 24h", "Alerty z ostatnich 24 h"],
    },
    "OpenDTU": {
        "type": "opendtu", "icon": "", "options": {"opsDetails": "status,power,yield,limit,dataAge,temperature,efficiency", "opsLimit": 2},
        "compact": {"": {"total": {"YieldDay": {"v": 2410, "u": "Wh"}, "Power": {"v": 530, "u": "W"}}, "inverters": [{"limit_absolute": 800}, {"limit_absolute": 800}]}},
        "extended": {"sections": [opssection("inverters",
            row(0, kind="inverter", status="producing", fields=[field("power", 530, "watts"), field("yieldDay", 2410, "wattHours"), field("yieldTotal", 128, "kilowattHours"), field("temperature", 36.2, "celsius"), field("efficiency", 93, "percent"), field("limit", 800, "watts"), field("dataAge", 12, "duration")]),
            row(1, kind="inverter", status="offline", fields=[field("limit", 800, "watts"), field("dataAge", 7200, "duration")]),
        )]},
        "expected": ["Inverters", "Falowniki"],
    },
    "Spoolman": {
        "type": "spoolman", "icon": "spoolman", "options": {"opsDetails": "weight,length,progress,material,dates", "opsLimit": 3},
        "compact": {"spools": [
            {"id": 1, "filament": {"name": "PLA A"}, "initial_weight": 1000, "remaining_weight": 720},
            {"id": 2, "filament": {"name": "PETG B"}, "initial_weight": 1000, "remaining_weight": 0},
        ]},
        "extended": {"sections": [opssection("spools",
            row(0, kind="spool", fields=[field("remainingWeight", 720, "grams"), field("usedWeight", 280, "grams"), field("remainingLength", 240, "meters"), field("usedLength", 93, "meters"), field("remainingPercent", 72, "percent"), field("material", "PLA", "text"), field("lastUsed", A, "date")]),
            row(1, kind="spool", fields=[field("remainingWeight", 0, "grams"), field("usedWeight", 1000, "grams"), field("remainingLength", 0, "meters"), field("remainingPercent", 0, "percent"), field("material", "PETG", "text")]),
        )]},
        "expected": ["Filament spools", "Szpule filamentu"],
    },
}
GROUPS = {"Storage and library": ["TrueNAS", "Komga"], "Games and monitoring": ["RomM", "UptimeRobot"],
          "Infrastructure": ["Komodo", "CrowdSec"], "Telemetry": ["OpenDTU", "Spoolman"]}
