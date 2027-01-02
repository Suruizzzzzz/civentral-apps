// Receives public map pins, route geometry, and requested foreground location only.
export const TRANSPORT_MAP_HTML = String.raw`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://unpkg.com; style-src 'unsafe-inline' https://unpkg.com; worker-src blob:; child-src blob:; img-src data: blob: https://tiles.openfreemap.org; connect-src https://tiles.openfreemap.org; font-src https://tiles.openfreemap.org;">
<link href="https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css" rel="stylesheet">
<style>
html,body,#map{margin:0;width:100%;height:100%;overflow:hidden;background:#edf2f2}
.map-attribution{position:absolute;z-index:2;right:4px;bottom:8px;max-width:calc(100vw - 20px);padding:2px 5px;border-radius:4px;background:#fffd;color:#334155;font:9px/13px Arial,sans-serif;text-align:right}
.map-attribution a{color:#334155;text-decoration:none}
.pin{width:34px;height:34px;border:3px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#1e3a8a;box-shadow:0 2px 5px #0005;display:flex;align-items:center;justify-content:center;cursor:pointer}
.pin span{transform:rotate(45deg);font:bold 15px Arial;color:white}
.pin.selected{background:#0284c7;outline:3px solid #38bdf855}
.user{width:15px;height:15px;border:3px solid white;border-radius:50%;background:#2563eb;box-shadow:0 0 0 6px #2563eb33}
</style>
</head><body><div id="map" role="region" aria-label="Transport map"></div><div class="map-attribution" aria-label="Map data attribution"><a href="https://www.openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></div>
<script>
(function(){
  function post(type,extra){window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({type:type},extra)));}
  window.mapFailed=function(){post('error');};
  window.addEventListener('error',window.mapFailed);
  window.startTransportMap=function(){
    var map=null,latest=null,loaded=false,markers=[],pendingCamera=null,announced=false;
    function lngLat(p){return [p.longitude,p.latitude];}
    function safePadding(p){
      var height=document.documentElement.clientHeight,width=document.documentElement.clientWidth;
      var top=Math.max(0,p.top),bottom=Math.max(0,p.bottom),left=Math.max(0,p.left),right=Math.max(0,p.right);
      var sy=Math.min(1,Math.max(0,height-100)/Math.max(1,top+bottom));
      var sx=Math.min(1,Math.max(0,width-100)/Math.max(1,left+right));
      return {top:top*sy,bottom:bottom*sy,left:left*sx,right:right*sx};
    }
    function update(){
      if(!loaded || !latest)return;
      map.setPadding(safePadding(latest.padding));
      document.querySelector('.map-attribution').style.bottom=Math.max(8,latest.padding.bottom)+'px';
      markers.forEach(function(marker){marker.remove();});markers=[];
      latest.points.forEach(function(point){
        var element=document.createElement('div');
        if(point.kind==='user'){element.className='user';element.setAttribute('aria-label',point.label);}
        else{
          element=document.createElement('button');element.type='button';
          element.className='pin'+(point.selected?' selected':'');
          element.setAttribute('aria-label',point.label);element.title=point.label;
          var label=document.createElement('span');label.textContent=point.kind==='parking'?'P':'T';element.appendChild(label);
          element.addEventListener('click',function(event){event.stopPropagation();post('point',{id:point.id});});
        }
        var wrapper=document.createElement('div');wrapper.appendChild(element);
        markers.push(new maplibregl.Marker({element:wrapper,anchor:point.kind==='user'?'center':'bottom'}).setLngLat(lngLat(point)).addTo(map));
      });
      map.getSource('route').setData({type:'FeatureCollection',features:latest.route.length<2?[]:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:latest.route.map(lngLat)}}]});
    }
    function camera(command){
      if(!loaded){pendingCamera=command;return;}
      if(command.type==='fit'){
        if(!command.coordinates.length)return;
        var bounds=new maplibregl.LngLatBounds();command.coordinates.forEach(function(p){bounds.extend(lngLat(p));});
        map.fitBounds(bounds,{padding:safePadding(command.padding),maxZoom:17,duration:command.animated?350:0});
      }else{
        map.easeTo({center:lngLat(command.coordinate),zoom:command.zoom===undefined?14:command.zoom,padding:safePadding(latest.padding),duration:350});
      }
    }
    window.transportMapReceive=function(command){
      if(command.type==='update'){
        latest=command;
        if(!map){
          try{
            map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:lngLat(command.initialCenter),zoom:12,attributionControl:false,pitchWithRotate:false,dragRotate:false});
            map.touchZoomRotate.disableRotation();
            map.on('error',window.mapFailed);
            map.on('webglcontextlost',window.mapFailed);
            map.on('movestart',function(event){if(event.originalEvent)post('move');});
            map.on('load',function(){
              map.addSource('route',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
              map.addLayer({id:'route-outline',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':10}});
              map.addLayer({id:'route-line',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0284c7','line-width':7}});
              loaded=true;update();if(pendingCamera){camera(pendingCamera);pendingCamera=null;}
            });
            map.on('idle',function(){if(loaded && map.areTilesLoaded() && !announced){announced=true;post('ready');}});
          }catch(error){window.mapFailed();}
        }else update();
      }else camera(command);
    };
    post('boot');
  };
})();
</script>
<script src="https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js" onload="startTransportMap()" onerror="mapFailed()"></script>
</body></html>`;
