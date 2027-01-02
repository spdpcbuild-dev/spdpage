"""Dedicated operational telemetry: actual compact proxy and normalized reader shapes."""
G = 1024**3
A = "2027-01-01T10:00:00Z"

def field(label, value, unit="number"):
    return {"label": label, "value": value, "unit": unit}

def row(id, kind, fields, status=None):
    item = {"id": id, "kind": kind, "fields": fields}
    if status is not None:
        item["status"] = status
    return item

def section(id, *rows):
    return {"id": id, "rows": list(rows)}

def scalars(id, *values):
    return section(id, *[row(v["label"], v["label"], [v]) for v in values])

def ops(kind, icon, compact, sections, labels, **opts):
    return {"type": kind, "icon": icon, "options": {"opsLimit": 3, **opts},
            "compact": compact, "extended": {"sections": sections}, "expected": labels}

TYPES = {
    "APC UPS": ops("apcups", "apc",
        {"": {"status": "ONLINE", "load": "24.0 Percent", "bcharge": "100.0 Percent", "timeleft": "32.0 Minutes"}},
        [section("ups", row("ups", "ups", [field("battery", 100, "percent"), field("load", 24, "percent"),
            field("runtime", 1920, "duration"), field("inputVoltage", 231, "volts"), field("outputVoltage", 230, "volts"),
            field("batteryVoltage", 13.6, "volts"), field("frequency", 50, "hertz"), field("temperature", 26, "celsius"),
            field("nominalPower", 600, "watts"), field("batteryTime", 0, "duration")], "online"))],
        ["UPS readings", "Odczyty UPS"], opsDetails="status,battery,load,runtime,inputVoltage,outputVoltage,batteryVoltage,frequency,temperature,nominalPower,batteryTime"),
    "Dockhand": ops("dockhand", "dockhand",
        {"dashboard/stats":[{"id": 1, "name": "demo-host", "online": True, "containers":{"running": 10, "total": 12, "stopped": 2, "paused": 0, "pendingUpdates": 3},
                              "metrics":{"cpuPercent": 7.5,"memoryPercent": 42.2},"images":{"total": 15},"volumes":{"total": 9},"networks":{"total": 5},"stacks":{"running": 4,"total": 5},"events":{"today": 21}}]},
        [section("environments", row(0,"environment",[field("total",12),field("running",10),field("stopped",2),field("paused",0),
            field("updates",3),field("cpu",7.5,"percent"),field("memory",42.2,"percent"),field("images",15),
            field("volumes",9),field("networks",5),field("stacks",5),field("today",21)],"up"))],
        ["Environments","Środowiska"],opsDetails="status,containers,updates,cpu,memory,images,volumes,networks,stacks,events"),
    "What's Up Docker": ops("whatsupdocker", "whats-up-docker",
        {"containers":[{"updateAvailable":True,"status":"running"},{"updateAvailable":False,"status":"running"},{"updateAvailable":False,"status":"stopped"}]},
        [section("containers",
          row(0,"container",[field("status","running","label"),field("current","1.2.0","text"),field("candidate","1.3.0","text"),field("updateKind","tag","label"),field("detected",A,"date")],"available"),
          row(1,"container",[field("status","running","label"),field("current","2.1.0","text"),field("candidate","2.1.0","text")],"notReported"),
          row(2,"container",[field("status","stopped","label"),field("current","3.0.0","text")],"unknown"))],
        ["Containers","Kontenery"], opsDetails="status,updates,versions,updateKind,dates"),
    "Pulse": ops("pulse","pulse",{"summary":{"nodes":3,"vms":8,"containers":12}},
        [scalars("pulseTypes",field("total",32),field("agents",3),field("vms",8),field("systemContainers",12),field("dockerResources",9)),
         scalars("pulseStates",field("online",3),field("running",25),field("stopped",4)),
         scalars("pulseSources",field("proxmox",23),field("docker",9)),
         scalars("pulseHealth",field("activeAlerts",1),field("ok",27),field("attention",4),field("critical",1))],
        ["Resources by type","Zasoby wg typu"],version=2,opsDetails="pulseTypes,pulseStates,pulseSources,pulseHealth"),
    "Homebridge": ops("homebridge","homebridge",{"info":{"status":"up","updateAvailable":False,"plugins":{"updatesAvailable":True},"childBridges":{"total":3,"running":2}}},
        [scalars("bridgeStatus",field("up",1),field("bridgeUpdate",0)),scalars("pluginCounts",field("plugins",6),field("updates",1)),
         scalars("childCounts",field("total",3),field("ok",2),field("pending",0),field("down",1),field("unknown",0)),
         scalars("pairingCounts",field("paired",2),field("unpaired",1),field("unknown",0))],
        ["Bridge and updates","Mostek i aktualizacje"],opsDetails="bridgeStatus,pluginCounts,childCounts,pairingCounts"),
    "Gotify": ops("gotify","gotify",{"application":{"count":3},"message":{"count":5},"client":{"count":2}},
        [scalars("applications",field("applications",3)),scalars("clients",field("clients",2)),
         scalars("messagePage",field("messages",5),field("morePages","no","label")),
         section("priorities",row("priority-0","priority",[field("priority",0),field("messages",2)]),row("priority-5","priority",[field("priority",5),field("messages",3)])),
         scalars("messageActivity",field("messages24h",2),field("messages7d",5),field("contributingApps",3))],
        ["Returned message page","Zwrócona strona wiadomości"],opsDetails="applications,clients,messagePage,priorities,messageActivity"),
    "Glances": ops("glances","glances",{"3/cpu":{"total":24,"user":16,"system":6,"iowait":2,"steal":0},"3/quicklook":{"cpu_name":"Demo CPU"}},
        [scalars("cpuBreakdown",field("cpuUser",16,"percent"),field("cpuSystem",6,"percent"),field("cpuIowait",2,"percent"),field("cpuSteal",0,"percent")),
         scalars("memoryDetails",field("total",16*G,"bytes"),field("availableMemory",9*G,"bytes"),field("free",4*G,"bytes"),
            field("cached",5*G,"bytes"),field("buffers",100000000,"bytes"),field("used",7*G,"bytes"),field("usage",43.75,"percent")),
         section("filesystem",row(0,"filesystemItem",[field("total",500*G,"bytes"),field("used",220*G,"bytes"),field("free",280*G,"bytes"),field("usage",44,"percent")])),
         section("networkDetails",row(0,"interface",[field("rx",3500000,"byterate"),field("tx",1100000,"byterate")]))],
        ["CPU breakdown","Szczegóły CPU"],version=3,metric="cpu",chart=False,opsDetails="cpuBreakdown,memoryDetails,filesystem,networkDetails"),
    "Frigate": ops("frigate","frigate",{"stats":{"num_cameras":3,"uptime":86400,"version":"0.16.0"}},
        [scalars("counts",field("detectionRate",15.2,"fps"),field("serviceUptime",86400,"duration"),field("version","0.16.0","text")),
         section("detectors",row(0,"detector",[field("inference",12.5,"milliseconds"),field("temperature",54,"celsius"),field("cpu",3.1,"percent"),field("memory",2.4,"percent")])),
         section("storage",row(0,"storageDevice",[field("total",200*G,"bytes"),field("used",80*G,"bytes"),field("free",120*G,"bytes")])),
         section("gpu",row(0,"gpu",[field("gpu",14.5,"percent"),field("memory",18.1,"percent")]))],
        ["Inventory counts","Liczniki zasobów"],opsDetails="detectionRate,detectors,storage,gpu,serviceUptime,version"),
    "Moonraker": ops("moonraker","klipper",
        {"print_stats":{"result":{"status":{"print_stats":{"state":"printing","info":{"current_layer":42,"total_layer":120}}}}},
         "display_status":{"result":{"status":{"display_status":{"progress":0.35}}}},"webhooks":{"result":{"status":{"webhooks":{"state":"ready"}}}}},
        [section("printer",row("printer","printer",[field("progress",35,"percent"),field("currentLayer",42),field("totalLayer",120),field("printTime",3600,"duration"),
           field("totalTime",3650,"duration"),field("filamentUsed",5.2,"meters"),field("fan",65,"percent")],"printing"),
           row("nozzle","nozzle",[field("temperature",205,"celsius"),field("target",205,"celsius")]),
           row("bed","bed",[field("temperature",60,"celsius"),field("target",60,"celsius")]))],
        ["Printer readings","Odczyty drukarki"],opsDetails="status,progress,layers,printTime,filamentUsed,nozzle,bed,fan"),
    "Pterodactyl": ops("pterodactyl","pterodactyl",{"nodes":{"data":[{"attributes":{"relationships":{"servers":{"data":[{}, {}, {}]}}}},{"attributes":{"relationships":{"servers":{"data":[{}, {}]}}}}]}},
        [section("nodes",row(0,"node",[field("servers",3),field("memoryAllocation",4*G,"bytes"),field("memoryCapacity",8*G,"bytes"),
             field("diskAllocation",30*G,"bytes"),field("diskCapacity",60*G,"bytes"),field("memoryOverallocate","unlimited","label"),field("diskOverallocate",0,"percent")],"configured"),
          row(1,"node",[field("servers",2),field("memoryAllocation",2*G,"bytes"),field("memoryCapacity",4*G,"bytes"),
             field("diskAllocation",10*G,"bytes"),field("diskCapacity",30*G,"bytes")],"maintenance"))],
        ["Nodes (returned)","Węzły (zwrócone)"],opsDetails="status,servers,memoryAllocation,diskAllocation,overallocation"),
}
TYPES["Gotify"]["upstream_compact"] = {"application":[{},{},{}],"client":[{},{}],"message":{"messages":[{},{},{},{},{}]}}
TYPES["Frigate"]["upstream_compact"] = {**TYPES["Frigate"]["compact"], "events": []}
TYPES["Glances"]["compact_expected"] = ["Demo CPU", "Demo CPU"]
GROUPS = {"Operations":list(TYPES)[:6], "Telemetry":list(TYPES)[6:]}
