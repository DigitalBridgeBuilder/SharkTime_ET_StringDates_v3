
import { useEffect, useState } from "react";
import { SPOTS } from "../lib/spots";
import { speciesForMonth } from "../lib/species";
import { fmtTimeET, degToCompass, todayKeyET, addDaysKeyET, parseNoaa } from "../lib/utils";

const MIN_AIR = 55;
const MAX_WIND = 20;

type Wx = { wind:number; windDir:number; temp:number; precip:number; precipProb:number };

export default function Today(){
  const [spotId,setSpotId]=useState<string>("palm");
  const [wx,setWx]=useState<Wx|null>(null);
  const [prime,setPrime]=useState<string>("Choose a spot");
  const [go,setGo]=useState<"Go"|"No-Go"|"">("");
  const [rainGate,setRainGate]=useState<boolean>(true);
  const active = SPOTS.find(s=>s.id===spotId) || SPOTS.find(s=>s.id==="palm") || SPOTS[0];

  const loadTides = async () => {
    if(!active.noaaStation) return;
    const b = todayKeyET();
    const e = addDaysKeyET(new Date(), 2);
    const r = await fetch(`/api/noaa?station=${active.noaaStation}&begin=${b}&end=${e}`);
    const data = await r.json();

    const now = new Date();
    const highs = (data.predictions||[])
      .filter((p:any)=>p.type==="H")
      .map((p:any)=>parseNoaa(p.t))
      .filter((d:Date)=> d >= now)
      .sort((a:Date,b:Date)=>a.getTime()-b.getTime());

    if(highs.length){
      const nextHigh = highs[0];
      const st = new Date(nextHigh.getTime()-3*3600*1000);
      const en = new Date(nextHigh.getTime()+1*3600*1000);
      setPrime(`High ${fmtTimeET(nextHigh)}. Best ${fmtTimeET(st)} to ${fmtTimeET(en)}.`);
    } else {
      setPrime("No upcoming high tide in range");
    }
  };

  const loadWx = async () => {
    if(!active.lat) return;
    const r = await fetch(`/api/weather?lat=${active.lat}&lon=${active.lon}`);
    const data = await r.json();

    const times: string[] = data?.hourly?.time || [];
    if(times.length){
      // choose the slot nearest to now
      const now = Date.now();
      let bestI = 0, bestDiff = Infinity;
      times.forEach((t,idx)=>{
        const diff = Math.abs(new Date(t).getTime() - now);
        if(diff < bestDiff){ bestDiff = diff; bestI = idx; }
      });

      const idx = (typeof i==='number' && i>=0) ? i : bestI;
      const wind = Math.round(data.hourly.wind_speed_10m?.[idx] ?? 0);
      const windDir = Math.round(data.hourly.wind_direction_10m?.[idx] ?? 0);
      const temp = Math.round(data.hourly.temperature_2m?.[idx] ?? 0);
      const precip = Number(data.hourly.precipitation?.[idx] ?? 0);
      const precipProb = Number(data.hourly.precipitation_probability?.[idx] ?? 0);

      setWx({wind,windDir,temp,precip,precipProb});
      const rainBlock = rainGate && (precip>0.05 || precipProb>=40);
      const ok = (!rainBlock) && wind<=MAX_WIND && temp>=MIN_AIR;
      setGo(ok ? "Go" : "No-Go");
    } else { setWx(null); setGo(""); }
  };

  const refresh = async ()=>{ await Promise.all([loadTides(), loadWx()]); };

  useEffect(()=>{
    if(false){
      navigator.geolocation.getCurrentPosition(pos=>{
        const s = SPOTS.find(s=>Math.abs(s.lat-pos.coords.latitude)<0.5 && Math.abs(s.lon-pos.coords.longitude)<0.5);
        setSpotId(s?.id || "palm");
      }, ()=> setSpotId("palm"), {timeout:3000});
    }
  },[spotId]);

  useEffect(()=>{ if(spotId){ refresh(); } },[spotId, rainGate]);

  const species = speciesForMonth(new Date().getMonth()+1);

  return <>
    <div className="card">
      <div className="row">
        <div className="col">
          <div className="small">Spot</div>
          <select value={spotId} onChange={e=>setSpotId(e.target.value)}>
            {SPOTS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="col">
          <label className="small">Rain gate</label><br/>
          <input className="toggle" type="checkbox" checked={rainGate} onChange={e=>setRainGate(e.target.checked)} />
        </div>
        <div className="col"><a className="btn refresh" onClick={refresh}>Refresh</a></div>
      </div>
    </div>

    <div className="card">
      <h3>Prime Window</h3>
      <div className="small">{prime}</div>
    </div>

    <div className="card">
      <h3>Conditions</h3>
      <div className="kpi">
        <div className="pill">{wx?`Wind ${wx.wind} mph ${degToCompass(wx.windDir)}`:"—"}</div>
        <div className="pill">{wx?`Temp ${wx.temp}°F`:"—"}</div>
        <div className="pill">{wx?`Rain ${wx.precip.toFixed(2)} in`:"—"}</div>
        <div className="pill">{wx?`Chance ${wx.precipProb}%`:"—"}</div>
      </div>
      <div className="small" style={{marginTop:8}}>{go ? (go==="Go" ? <span className="badge go">Go</span> : <span className="badge nogo">No-Go</span>) : null}</div>
    </div>

    <div className="card">
      <h3>Active This Month</h3>
      <div className="small">{species.map(s=>`${s.name} · ${s.tip}`).join(" | ")}</div>
    </div>
  </>;
}
