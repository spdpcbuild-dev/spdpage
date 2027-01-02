"""Last newly extended native gallery: fictional media, network and quote fixtures."""
G=1024**3
A="2027-01-01T10:00:00Z"
C="2027-01-01T08:00:00Z"
def metric(name,value,format="number"):
    return {"name":name,"value":value,"format":format}
TYPES={
 "Emby":{"type":"emby","icon":"emby","options":{"enableBlocks":True,"enableMediaControl":False,"enableNowPlaying":False,"fields":["movies","series","episodes","songs"],"showCount":2},
         "upstreamOptions":{"enableNowPlaying":True,"enableUser":False},
         "compact":{"Count":{"MovieCount":124,"SeriesCount":38,"EpisodeCount":760,"SongCount":2040,"AlbumCount":340},
                    "Sessions":[{"Id":"demo-session","NowPlayingItem":{"Name":"Demo feature film","Type":"Movie","RunTimeTicks":72000000000},
                                 "PlayState":{"PositionTicks":49200000000,"IsPaused":False,"IsMuted":False},
                                 "TranscodingInfo":{"IsVideoDirect":False,"VideoDecoderIsHardware":True,"VideoEncoderIsHardware":True}}]},
         "spdpage_unrequested":["Sessions"],
         "extended":{"playing":[{"id":"e1","name":"Demo feature film","who":None,"left":38,"paused":False,"converted":True}],
                     "recent":[{"id":"e2","name":"Sample documentary","when":A},{"id":"e3","name":"Sample series","when":C}]},
         "expected":["Now playing","Teraz odtwarzane"]},
 "MikroTik":{"type":"mikrotik","icon":"mikrotik","options":{"networkRowCount":3},
        "compact":{"system":{"uptime":"5d12h","cpu-load":18,"free-memory":G,"total-memory":2*G},"leases":[{},{},{},{},{}]},
        "extended":{"resources":[{"id":"networkCpu","label":"networkCpu","value":18,"unit":"%"},
                                 {"id":"networkFreeRam","label":"networkFreeRam","value":G,"unit":"bytes"},
                                 {"id":"networkTotalRam","label":"networkTotalRam","value":2*G,"unit":"bytes"},
                                 {"id":"networkFreeDisk","label":"networkFreeDisk","value":128*1024**2,"unit":"bytes"},
                                 {"id":"networkTotalDisk","label":"networkTotalDisk","value":256*1024**2,"unit":"bytes"}],
                    "interfaces":[{"name":"ether1","type":"ether","running":True,"disabled":False,"rx":2*G,"tx":G},
                                  {"name":"ether2","type":"ether","running":False,"disabled":True,"rx":0,"tx":0},
                                  {"name":"bridge","type":"bridge","running":True,"disabled":False,"rx":4*G,"tx":3*G}]},
        "expected":["System resources","Zasoby systemowe"]},
 "Navidrome":{"type":"navidrome","icon":"navidrome","options":{"showCount":2,"mediaDetails":"ext_readingSummary,ext_readingLibraries,ext_readingStreams,ext_readingScanner,ext_readingScannedFiles,ext_readingScannedFolders,ext_readingNewestAlbums,ext_readingTracks,ext_readingDuration,ext_readingArtists"},
       "compact":{"getNowPlaying":{"subsonic-response":{"status":"ok","nowPlaying":{"entry":[{"id":"demo-1","artist":"Demo artist","title":"Sample track","album":"Demo album"}]}}}},
       "extended":{"sections":[{"title":"ext_readingSummary","metrics":[metric("ext_readingLibraries",2),metric("ext_readingStreams",1)],"rows":[]},
                   {"title":"ext_readingScanner","metrics":[metric("ext_readingScanner",False,"scanState"),metric("ext_readingScannedFiles",24_510),metric("ext_readingScannedFolders",1_820)],"rows":[]},
                   {"title":"ext_readingNewestAlbums","metrics":[],"rows":[{"id":"0","name":"Demo collection","note":"Demo artist","metrics":[metric("ext_readingTracks",10),metric("ext_readingDuration",2580,"duration")]},
                       {"id":"1","name":"Sample album","note":"Example artist","metrics":[metric("ext_readingTracks",8),metric("ext_readingDuration",2100,"duration")]}]}]},
       "expected":["Library overview","Przegląd biblioteki"],"compact_expected":["Demo artist - Sample track — Demo album","Demo artist - Sample track — Demo album"]},
 "CoinMarketCap":{"type":"coinmarketcap","icon":"","options":{"symbols":["DEMO"],"currency":"USD","defaultinterval":"24h","quoteDetails":"hour,day,week,month"},
       "compact":{"v1/cryptocurrency/quotes/latest":{"data":{"DEMO":{"id":1,"name":"Demo token","symbol":"DEMO","quote":{"USD":{"price":123.45,"percent_change_1h":0.12,"percent_change_24h":1.25,"percent_change_7d":-2.4,"percent_change_30d":4.6}}}}}},
       "expected":["Quote details","Szczegóły notowania"],"compact_expected":["Demo token","Demo token"],"inline_detail":True},
 "Stocks":{"type":"stocks","icon":"","options":{"watchlist":["DEMO"],"showUSMarketStatus":False,"quoteDetails":"open,high,low,previous,change"},
       "compact":{"quote":{"c":123.45,"dp":1.25,"o":121.1,"h":124.75,"l":120.8,"pc":121.93,"d":1.52}},
       "expected":["Quote details","Szczegóły notowania"],"compact_expected":["DEMO","DEMO"],"inline_detail":True},
}
GROUPS={"Media":[*list(TYPES)[:3]],"Sample quotes":list(TYPES)[3:]}
