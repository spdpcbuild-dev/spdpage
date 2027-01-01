"""Fictional, contract-shaped API responses; no production data."""
def m(name, value, format="number"):
    return dict(name=name,value=value,format=format)
def s(title, metrics=(), rows=()):
    return dict(title=title,metrics=list(metrics),rows=list(rows))
def r(id,name,**extra): return dict(id=id,name=name,**extra)
def d(name,value): return dict(name=name,value=value)
def item(type, compact, sections, expected, options=None):
    return dict(type=type,icon=type,compact=compact,extended=dict(sections=sections),expected=expected,options=options or {})
B=10**9
books=[{"mediaType":"book","stats":{"totalItems":84,"totalDuration":1008000}},
       {"mediaType":"podcast","stats":{"totalItems":16,"totalDuration":86400}}]
kavita={"seriesCount":42,"totalFiles":784,"chapterCount":312,"volumeCount":85,"totalGenres":12,"totalTags":24,"totalPeople":8,"totalSize":21*B}
indexers=[
    dict(indexerName="Demo indexer A",numberOfQueries=1120,numberOfGrabs=87,numberOfFailedQueries=3,numberOfFailedGrabs=0,averageResponseTime=238,averageGrabResponseTime=324,numberOfRssQueries=205,numberOfAuthQueries=14,numberOfFailedRssQueries=0,numberOfFailedAuthQueries=0),
    dict(indexerName="Demo indexer B",numberOfQueries=820,numberOfGrabs=38,numberOfFailedQueries=0,numberOfFailedGrabs=0,averageResponseTime=189,averageGrabResponseTime=230,numberOfRssQueries=110,numberOfAuthQueries=3,numberOfFailedRssQueries=0,numberOfFailedAuthQueries=0)]
indexer_fields=[("prowlarr.numberOfQueries","numberOfQueries"),("prowlarr.numberOfGrabs","numberOfGrabs"),("prowlarr.numberOfFailQueries","numberOfFailedQueries"),("prowlarr.numberOfFailGrabs","numberOfFailedGrabs"),("ext_mediaResponse","averageResponseTime","ms"),("ext_mediaGrabResponse","averageGrabResponseTime","ms"),("ext_mediaRssQueries","numberOfRssQueries"),("ext_mediaAuthQueries","numberOfAuthQueries"),("ext_mediaFailedRss","numberOfFailedRssQueries"),("ext_mediaFailedAuth","numberOfFailedAuthQueries")]
jackett=[dict(name="Demo indexer A",last_error="",type="public",language="en"),dict(name="Demo indexer B",last_error="Sample unavailable",type="private",language="pl")]
storage=dict(cleanupTotals=dict(itemsHandled=35,episodesHandled=24,moviesHandled=8,showsHandled=1,seasonsHandled=2,bytesHandled=36*B),collectionSummary=dict(activeSizeBytes=28*B,movieSizeBytes=12*B,showSizeBytes=16*B,totalCollectionCount=3,reclaimableCount=2,inactiveCount=1,reclaimableUsingFallback=False),totals=dict(totalSpace=1000*B,freeSpace=340*B,accurateTotalSpace=True),topCollections=[dict(title="Demo collection A",mediaCount=18,totalSizeBytes=12*B,isActive=True),dict(title="Demo collection B",mediaCount=24,totalSizeBytes=16*B,isActive=True)])
cleanup=[m("maintainerr."+k,storage["cleanupTotals"][k]) for k in ["itemsHandled","episodesHandled","moviesHandled","showsHandled","seasonsHandled"]]
cleanup+= [m("maintainerr."+label,storage["collectionSummary"][key],"bytes") for label,key in [("reclaimable","activeSizeBytes"),("movieReclaimable","movieSizeBytes"),("showReclaimable","showSizeBytes")]]
cleanup += [m("maintainerr.totalCapacity",1000*B,"bytes"),m("ext_mediaFree",340*B,"bytes"),m("ext_mediaBytesHandled",36*B,"bytes"),m("ext_mediaCollections",3),m("ext_mediaReclaimableCount",2),m("ext_mediaInactiveCount",1)]
activity=dict(stream_count="1",stream_count_direct_play=1,stream_count_transcode=0,stream_count_direct_stream=0,total_bandwidth=8240,sessions=[
 dict(session_key="demo",full_title="Demo feature",title="Demo feature",media_type="movie",duration=3600000,view_offset=900000,progress_percent=25,state="playing",video_decision="direct play",audio_decision="direct play")])
def subtitle_history(i,name,language,provider,score):
    return r(i,name,details=[d("ext_mediaSubtitleLanguages",language),d("ext_mediaSubtitleProvider",provider),d("ext_mediaSubtitleScore",score),d("ext_mediaSubtitleTimestamp","2027-01-01")])
TYPES={
 "Audiobookshelf":item("audiobookshelf",{"libraries":books},
 [s("ext_readingSummary",[m("ext_readingLibraries",2),m("ext_readingAudioTracks",248),m("ext_readingSize",17*B,"bytes"),m("ext_readingDuration",1094400,"duration"),m("ext_readingItems",100)])],["Library overview","Przegląd biblioteki"]),
 "Jellystat":item("jellystat",{"getViewsByLibraryType":{"Audio":14,"Movie":5,"Series":9,"Other":0}},
 [s("ext_readingSummary",[m("ext_readingPlays",28),m("ext_readingDuration",18600,"duration")]),
  s("ext_readingDaily",rows=[r(i,date,dateISO=date,metrics=[m("ext_readingPlays",plays),m("ext_readingDuration",mins*60,"duration")]) for i,(date,plays,mins) in enumerate([("2027-01-01",6,80),("2026-12-31",10,95),("2026-12-30",12,135)])])],["Daily playback","Odtworzenia według dni"],{"days":7}),
 "Kavita":item("kavita",{"info":kavita},[s("ext_mediaLibrary",[m("kavita.seriesCount",42),m("kavita.totalFiles",784),m("ext_mediaChapters",312),m("ext_mediaVolumes",85),m("ext_mediaGenres",12),m("ext_mediaTags",24),m("ext_mediaPeople",8),m("ext_mediaTotalSize",21*B,"bytes")])],["Library statistics","Statystyki biblioteki"]),
 "Bazarr":item("bazarr",{"episodes":{"total":3},"movies":{"total":2}},
 [s("bazarr.missingEpisodes",rows=[r(0,"Demo series · 1x2 · Sample episode",details=[d("ext_mediaSubtitleLanguages","en, pl")]),r(1,"Demo series · 1x3 · Sample episode",details=[d("ext_mediaSubtitleLanguages","pl")]),r(2,"Demo series B · 1x1 · Sample episode",details=[d("ext_mediaSubtitleLanguages","en")])]),
  s("bazarr.missingMovies",rows=[r(0,"Demo feature A",details=[d("ext_mediaSubtitleLanguages","en")]),r(1,"Demo feature B",details=[d("ext_mediaSubtitleLanguages","pl")])]),
  s("ext_mediaEpisodeHistory",rows=[subtitle_history(0,"Demo series · 1x1 · Sample episode","en","Demo provider","96%")]),
  s("ext_mediaMovieHistory",rows=[subtitle_history(0,"Demo feature C","pl","Demo provider","98%")])],["Episode subtitle history","Historia napisów do odcinków"]),
 "Prowlarr":item("prowlarr",{"indexerstats":{"indexers":indexers}},[s("ext_mediaIndexers",rows=[r(i,entry["indexerName"],dot="wait" if i==0 else None,metrics=[m(f[0],entry[f[1]],f[2] if len(f)>2 else "number") for f in indexer_fields]) for i,entry in enumerate(indexers)])],["Indexer details","Szczegóły indeksatorów"]),
 "Jackett":item("jackett",{"indexers":jackett},[s("ext_mediaIndexers",rows=[r(i,j["name"],dot="bad" if j["last_error"] else "good",status="ext_mediaError" if j["last_error"] else "ext_mediaNoError",details=[d("ext_mediaIndexerType",j["type"]),d("ext_mediaIndexerLanguage",j["language"])]) for i,j in enumerate(jackett)])],["Indexer details","Szczegóły indeksatorów"]),
 "Maintainerr":item("maintainerr",{"":storage},[s("ext_mediaCleanup",cleanup),s("ext_mediaTopCollections",rows=[r(i,c["title"],dot="good",metrics=[m("ext_mediaItemCount",c["mediaCount"]),m("ext_mediaTotalSize",c["totalSizeBytes"],"bytes")]) for i,c in enumerate(storage["topCollections"])])],["Cleanup and storage","Porządki i pamięć"]),
 "Tautulli":item("tautulli",{"get_activity":{"response":{"result":"success","data":activity}}},[s("ext_playing",[m("ext_mediaStreams",1),m("ext_mediaDirect",1),m("ext_mediaTranscodes",0),m("ext_mediaDirectStream",0),m("ext_mediaBandwidth",8240,"kbps")],[r(0,"Demo feature",progress=25)]),s("ext_mediaHistory",rows=[r(0,"Demo feature B",timestamp=1798790400),r(1,"Demo feature C",timestamp=1798704000)])],["Now playing","Teraz odtwarzane"],{"enableUser":False}),
}
GROUPS={"Media library":["Audiobookshelf","Jellystat","Kavita","Tautulli"],"Management":["Bazarr","Prowlarr","Jackett","Maintainerr"]}
