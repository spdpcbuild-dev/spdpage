"""Third gallery batch: the original approved widget family, offline fixtures."""
G = 10**9
A = "2026-12-31T22:00:00Z"
C = "2027-01-01T08:00:00Z"
B = "2027-01-03T18:00:00Z"


def row(ident, **kwargs):
    return {"id": ident, **kwargs}


def torrent(ident, name, size, progress, state, down=0, up=0, eta=0, completed=0):
    return {"hash": str(ident), "name": name, "size": size, "progress": progress,
            "state": state, "dlspeed": down, "upspeed": up, "eta": eta, "completion_on": completed}


def library(downloads, upcoming):
    return {"downloads": downloads, "upcoming": upcoming}


# All names are fictional descriptors, not actual media titles or personal data.
TYPES = {
    "HBM": {
        "type": "hbm", "icon": "", "upstream": False,
        "options": {"fields": ["passed", "warning", "failed", "alarms", "hosts", "queued", "schedules"],
                    "metricHistory": "hbm.passed,hbm.failed"},
        "compact": {"summary": {"passed": 18, "warning": 2, "failed": 1, "alarms": 1, "hosts": 3, "queued": 2, "schedules": 5}},
        "expected": ["Observed metric history", "Historia obserwowanych parametrów"],
    },
    "qBittorrent": {
        "type": "qbittorrent", "icon": "qbittorrent",
        "options": {"fields": ["leech", "complete", "seed", "download", "upload"],
                    "enableLeechProgress": False, "downloadsBy": "speed"},
        "compact": {"torrents": [
            torrent(1, "Demo Linux ISO", 4*G, .58, "downloading", 5_242_880, 120_000, 320),
            torrent(2, "Public sample archive", 2*G, .30, "queuedDL", 0, 0),
            torrent(3, "Open dataset", 500_000_000, 1, "uploading", 0, 262_144, completed=1798788600),
            torrent(4, "Demo documentation", 150_000_000, 1, "stalledUP", 0, 0, completed=1798702200),
        ]},
        "expected": ["Downloading", "Pobierane"],
    },
    "Sonarr": {
        "type": "sonarr", "icon": "sonarr",
        "options": {"fields": ["wanted", "missing", "queued", "series"], "enableQueue": False},
        "compact": {"wanted/missing": {"totalRecords": 4}, "queue": {"totalRecords": 2},
                    "series": [{"id": 1, "statistics": {"episodeCount": 12, "episodeFileCount": 10}},
                               {"id": 2, "statistics": {"episodeCount": 10, "episodeFileCount": 8}}],
                    "queue/details": []},
        "extended": library(
            [row(1, name="Sample series A", about="S02E03", state="downloading", progress=58, left=320),
             row(2, name="Sample series B", about="S01E08", state="stuck", progress=10)],
            [row(1, name="Sample series A", about="S02E04", when=B, clock=True, ready=False),
             row(2, name="Sample series B", about="S01E09", when="2027-01-05T13:00:00Z", clock=True, ready=True)]),
        "expected": ["Downloading", "Pobierane"],
    },
    "Radarr": {
        "type": "radarr", "icon": "radarr",
        "options": {"fields": ["wanted", "missing", "queued", "movies"], "enableQueue": False},
        "compact": {"movie": {"wanted": 5, "missing": 8, "have": 128, "all": []},
                    "queue/status": {"totalCount": 1}, "queue/details": []},
        "extended": library(
            [row(1, name="Sample movie A", about="2026", state="downloading", progress=75, left=180)],
            [row(1, name="Sample movie B", about="2027", when=B, clock=False, release="digital", ready=False),
             row(2, name="Sample movie C", about="2027", when="2027-01-08T00:00:00Z", clock=False, ready=True)]),
        "expected": ["Downloading", "Pobierane"],
    },
    "Lidarr": {
        "type": "lidarr", "icon": "lidarr",
        "options": {"fields": ["wanted", "missing", "queued", "artists"]},
        "compact": {"artist": [{"id": 1, "statistics": {"trackCount": 12, "trackFileCount": 10}},
                               {"id": 2, "statistics": {"trackCount": 11, "trackFileCount": 8}}],
                    "wanted/missing": {"totalRecords": 2}, "queue/status": {"totalCount": 1}},
        "extended": library(
            [row(1, name="Sample artist A", about="Sample album A", state="downloading", progress=42, left=90)],
            [row(1, name="Sample artist B", about="Sample album B", when=B, clock=False, ready=False),
             row(2, name="Sample artist C", about="Sample album C", when="2027-01-12T00:00:00Z", clock=False, ready=True)]),
        "expected": ["Downloading", "Pobierane"],
    },
    "Seerr": {
        "type": "seerr", "icon": "seerr", "upstream_unrequested": ["issue/count"], "options": {"fields": ["pending", "approved", "completed", "processing", "issues"]},
        "compact": {"request/count": {"pending": 2, "approved": 5, "completed": 12, "processing": 3, "available": 12},
                    "issue/count": {"open": 1, "total": 3}},
        "extended": {"waiting": 2,
                     "pending": [row(1, name="Sample movie A", who="Demo user 1", when=C, about="2027"),
                                 row(2, name="Sample series B", who="Demo user 2", when=A, about="2027 · S1")],
                     "recent": [row(3, name="Sample series C", who="Demo user 1", when=A, about="2026 · S2", state="available"),
                                row(4, name="Sample movie D", who="Demo user 2", when=A, about="2026", state="working")]},
        "expected": ["Waiting for approval", "Czekają na zgodę"],
    },
    "Speedtest Tracker": {
        "type": "speedtest", "icon": "speedtest-tracker", "options": {"version": 2, "showCount": 3},
        "compact": {"latestv2": {"data": {"download": 117_000_000, "upload": 38_500_000, "ping": 4.2}}},
        "extended": {"results": [
            row(101, status="completed", time=C, name="Demo server A", serverId=100, download=936_000_000, upload=308_000_000, ping=4.2, loss=0),
            row(100, status="completed", time=A, name="Demo server B", serverId=101, download=902_400_000, upload=292_800_000, ping=5.1, loss=0.1),
            row(99, status="failed", time="2026-12-31T20:00:00Z", name=None, serverId=None, download=None, upload=None, ping=None, loss=None),
        ]},
        "expected": ["Recent measurements", "Ostatnie pomiary"],
    },
    "PeaNUT": {
        "type": "peanut", "icon": "peanut", "options": {"peanutDetails": "battery.charge,battery.runtime,battery.voltage,ups.status,input.frequency,output.frequency,device.model",
                    "peanutCharts": "ups.load,ups.realpower"},
        "compact": {"devices": {"input.voltage": 231.2, "output.voltage": 230.1, "ups.load": 24, "ups.realpower": 145,
                    "battery.charge": 100, "battery.runtime": 1560, "battery.voltage": 13.4, "ups.status": "OL",
                    "input.frequency": 50.1, "output.frequency": 50.0, "ups.model": "Demo UPS"}},
        "expected": ["UPS details", "Szczegóły UPS"],
    },
}
GROUPS = {"Backup and downloads": ["HBM", "qBittorrent"], "Media automation": ["Sonarr", "Radarr"],
          "Music and requests": ["Lidarr", "Seerr"], "Network and power": ["Speedtest Tracker", "PeaNUT"]}
