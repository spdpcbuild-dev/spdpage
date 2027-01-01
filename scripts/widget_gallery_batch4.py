"""Public fictional API fixtures for native gallery batch 4."""
import json

C = "2027-01-01T08:00:00Z"
D = "2027-01-01T09:00:00Z"
def key(host, metric):
    return json.dumps([host, metric], separators=(",", ":"))
def metric(id, title, family, units, dimensions, **extra):
    return dict(id=id, title=title, family=family, context=id, units=units, dimensions=dimensions, **extra)
cpu = metric("system.cpu", "CPU utilization", "cpu", "%", ["user", "system"])
ram = metric("system.ram", "RAM usage", "memory", "MiB", ["used", "free"])
traffic = metric("system.net", "Network traffic", "network", "kilobits/s", ["received", "sent"])
traffic_key = key("@local", traffic["id"])
cpu_key, ram_key, child_key = key("@local",cpu["id"]), key("@local",ram["id"]), key("demo-node",cpu["id"])
hosts = [{"id":"@local","name":"Demo parent","state":"online"},{"id":"demo-node","name":"Demo child","state":"online"},
         {"id":"demo-desktop","name":"Demo Windows desktop","state":"online"},
         {"id":"demo-laptop","name":"Demo Windows laptop","state":"offline"}]
catalog = [cpu,ram,metric("system.load","System load","load","load",["load1","load5","load15"]),
           metric("disk.space","Disk space","disk","GiB",["used","available"]),
           traffic,
           metric("sensors.temperature","Temperature","temperature","°C",["cpu"]),
           metric("apps.processes","Processes","processes","processes",["running"]),
           metric("custom.sample","Custom sample","custom","count",["sample"])]
# Fixed direct sample points from the fictional API response, not extrapolated live history.
cpu_points=[[1798790400,12,4],[1798791300,15,4],[1798792200,7,3],[1798793100,None,5],[1798794000,17,5.4]]
history = [{"status":state,"ping":ping,"time":f"2027-01-01T08:{i*5:02}:00Z"} for i,(state,ping) in enumerate(
    [("up",8),("up",12),("maintenance",None),("pending",None),("up",6),("up",10)])]
failed = [{"status":state,"ping":ping,"time":f"2027-01-01T08:{i*5:02}:00Z"} for i,(state,ping) in enumerate(
    [("up",14),("up",16),("down",None),("down",None),("down",None),("down",None)])]
monitors = [{"id":1,"name":"Demo web service","type":"http","status":"up","history":history,"currentPing":10,"averagePing":9,
             "uptime":100,"time":history[-1]["time"],"certificateDays":24,"certificateValid":True,"tags":[{"name":"group","value":"demo"}]},
            {"id":2,"name":"Demo file service","type":"tcp","status":"down","history":failed,"currentPing":None,"averagePing":15,
             "uptime":96,"time":failed[-1]["time"],"tags":[]}]
inc = {"id":1,"title":"Demo incident","content":"Investigating sample service","created":C}
def heartbeat(samples):
    return [{"status":{"up":1,"down":0,"pending":2,"maintenance":3}[x["status"]],"ping":x["ping"],"time":x["time"]} for x in samples]
host_items = [{"id":"a","name":"Demo host A","status":"up","updated":C,"info":{"cpu":22,"mp":48,"dp":61,"dt":49,"bb":230000,
             "la":[.6,.8,1.1],"u":1728000,"sv":[12,1],"pu":[3]}},{"id":"b","name":"Demo host B","status":"up","updated":D,
             "info":{"cpu":0,"mp":25,"dp":43,"dt":35,"u":86400}},{"id":"c","name":"Demo host C","status":"down","info":{}}]
def disk(id,status,capacity,temp):
    return {"device":{"friendly_name":f"Demo disk {id}","host_id":"Demo host","model_name":f"Demo SSD {id}","capacity":capacity,
                      "device_protocol":"NVMe","device_status":status,"archived":False},
            "smart":{"temp":temp,"power_on_hours":1400,"collector_date":C},
            "temp_history":[{"date":"2026-12-31T22:00:00Z","temp":temp-1},{"date":C,"temp":temp}]}
def checkrow(id,**extensions):
    return {"id":id,"extensions":extensions}
h1=checkrow("a",name="Demo host A",state=0,last_check=C,plugin_output="Sample reachable")
h2=checkrow("b",name="Demo host B",state=1,last_check=C,plugin_output="Sample unreachable")
s1=checkrow("s1",host_name="Demo host A",description="Filesystem",state=0,last_check=C,plugin_output="Sample OK")
s2=checkrow("s2",host_name="Demo host A",description="Memory",state=1,last_check=C,plugin_output="Sample warning")
TYPES = {
 "Netdata":{"type":"netdata","icon":"netdata","options":{"netdataHosts":json.dumps(["@local","demo-node","demo-desktop","demo-laptop"]),
      "netdataReadings":json.dumps(["system.cpu","system.ram","system.net"]),"netdataCharts":json.dumps(["system.cpu","system.net"]), "netdataTrafficUnit":"MB/s"},
      "compact":{"info":{"alarms":{"warning":2,"critical":1}}},"netdata":{"summary":{"cpu":22.4,"ram":48.8,"rx":168000000,"tx":68000000},"hosts":hosts,
        "catalog/@local":catalog,"series/@local/system.cpu":{**cpu,"points":cpu_points,"latest":{"user":17,"system":5.4}},
        "series/@local/system.ram":{**ram,"points":[[1798794000,7808,8192]],"latest":{"used":7808,"free":8192}},
        "series/@local/system.net":{**traffic,"points":[[1798790400,145,-64],[1798792200,320,-102],[1798794000,210,-85]],"latest":{"received":210,"sent":-85}},
        "series/demo-node/system.cpu":{**cpu,"points":[[1798790400,24,7],[1798792200,13,4],[1798794000,15,6]],"latest":{"user":15,"system":6}},
        "series/demo-node/system.ram":{**ram,"points":[[1798794000,3500,4680]],"latest":{"used":3500,"free":4680}},
        "series/demo-node/system.net":{**traffic,"points":[[1798790400,120000,-24000],[1798792200,140000,-42000],[1798794000,130000,-20000]],"latest":{"received":130000,"sent":-20000}},
        "series/demo-desktop/system.cpu":{**cpu,"points":[[1798790400,18,3],[1798792200,12,2],[1798794000,10,3]],"latest":{"user":10,"system":3}},
        "series/demo-desktop/system.ram":{**ram,"points":[[1798794000,12600,20168]],"latest":{"used":12600,"free":20168}},
        "series/demo-desktop/system.net":{**traffic,"points":[[1798790400,160000,-48000],[1798792200,190000,-47000],[1798794000,168000,-42000]],"latest":{"received":168000,"sent":-42000}}},
      "expected":["Monitored hosts","Monitorowane hosty"]},
 "Uptime Kuma":{"type":"uptimekuma","icon":"uptime-kuma","options":{"kumaChart":True,"kumaHistory":True},
      "compact":{"status_page":{"publicGroupList":[{"id":1,"name":"Demo infrastructure","monitorList":monitors}],"incident":{**inc,"createdDate":C,"style":"danger"}},
                 "heartbeat":{"heartbeatList":{"1":heartbeat(history),"2":heartbeat(failed)},"uptimeList":{"1_24":1,"2_24":.96}}},
      "extended":{"groups":[{"id":1,"name":"Demo infrastructure","monitors":monitors}],"incidents":[inc],"maintenance":[]},
      "expected":["Demo infrastructure","Demo infrastructure"]},
 "AdGuard Home":{"type":"adguard","icon":"adguard-home","options":{},
      "compact":{"stats":{"num_dns_queries":18214,"num_blocked_filtering":3824,"num_replaced_safebrowsing":12,
                 "num_replaced_safesearch":0,"num_replaced_parental":4,"avg_processing_time":.0042}},
      "extended":{"filtering":[{"id":1,"label":"networkBlocked","value":3824},{"id":2,"label":"networkSafeBrowsing","value":12},
                               {"id":3,"label":"networkSafeSearch","value":0},{"id":4,"label":"networkParental","value":4}],
                  "clients":[5214,4200,3130],"queries":{"total":18214,"perPeriod":[840,920,1010],"blocked":[184,200,220]}},
      "expected":["Top clients","Najaktywniejsi klienci"]},
 "Portainer":{"type":"portainer","icon":"portainer","options":{},
      "compact":{"docker/summary":{"running":12,"stopped":2,"total":14},"docker/containers":[{"State":"running"}]*12+[{"State":"exited"}]*2},
      "upstream_unrequested":["docker/summary"],"spdpage_unrequested":["docker/containers"],"compact_unrequested":["docker/summary"],
      "extended":{"environments":[{"id":1,"name":"Demo environment A","online":True,"stacks":5,"images":12*10**9,"running":12,"total":14},
                                  {"id":2,"name":"Demo environment B","online":False,"running":None}],
                  "troubled":[{"id":1,"name":"Demo container","place":"Demo environment A","about":"Health check failed","reason":"unhealthy"}],
                  "stoppedStacks":[{"id":1,"name":"Demo stack"}]},
      "expected":["Demo environment A","Demo environment A"]},
 "Beszel":{"type":"beszel","icon":"beszel","options":{"serverDetails":"hosts,status,cpu,memory,disk,temp,network,load,uptime,services,updates"},
      "compact":{"systems":{"totalItems":3,"items":host_items}},"expected":["Demo host A","Demo host A"]},
 "Scrutiny":{"type":"scrutiny","icon":"scrutiny","options":{"serverDetails":"drives,status,hosts,model,capacity,protocol,temp,hours,checked,history"},
      "compact":{"settings":{"settings":{"metrics":{"status_threshold":3}}},"summary":{"data":{"summary":{"a":disk("A",0,10**12,35),"b":disk("B",3,4*10**12,41)}}}},
      "expected":["Demo disk A","Demo disk A"]},
 "Checkmk":{"type":"checkmk","icon":"checkmk","options":{"serverDetails":"hosts,services,status,checked,output"},
      "compact":{"hosts_info":{"value":[h2]},"services_info":{"value":[s2]}},"detail_proxy":{"host_details":{"value":[h1,h2]},"service_details":{"value":[s1,s2]}},
      "expected":["Demo host A","Demo host A"]},
 "Gitea":{"type":"gitea","icon":"gitea","options":{},"compact":{name:{"count":count} for name,count in
       [("notifications",3),("issues",2),("pulls",1),("repositories",3)]},
      "extended":{"repos":[{"id":1,"name":"demo/public-a","private":False,"issues":2,"pulls":1,"updated":C},
                           {"id":2,"name":"demo/public-b","private":False,"issues":0,"pulls":0,"updated":"2026-12-31T22:00:00Z"}],
                  "version":{"version":"1.25.0","latest":C}},"expected":["demo/public-a","demo/public-a"]},
}
GROUPS={"Monitoring":["Netdata","Uptime Kuma","Beszel","Checkmk"],"Infrastructure":["AdGuard Home","Portainer","Scrutiny","Gitea"]}
