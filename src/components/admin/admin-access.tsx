"use client";
import {useState} from "react";
import Link from "next/link";
import {Eye,EyeOff} from "lucide-react";
import {api} from "@/lib/api";

export function AdminAccess({installButton}: {installButton?: React.ReactNode}){
  const [visible,show]=useState(false);
  const [busy,wait]=useState(false);
  const [error,fail]=useState("");
  return <main className="co-access">
    <div className="co-stack">
      <Link className="co-logo" href="/"><img src="/bloc212-mark.png" alt="" width={44} height={44} style={{ borderRadius: 10, marginInlineEnd: 6 }} />BLOC<span style={{ color: "#e30613" }}>212</span></Link>
      <form onSubmit={async event=>{
        event.preventDefault();
        if(busy)return;
        const password=new FormData(event.currentTarget).get("password");
        wait(true);
        fail("");
        try{
          await api("auth/admin","POST",{password});
          location.reload();
        }catch(e){
          fail(e instanceof Error?e.message:"Connexion impossible.");
          wait(false);
        }
      }}>
        <h1>Administration</h1>
        <label>Mot de passe
          <input name="password" type={visible?"text":"password"} autoComplete="current-password" required maxLength={200}/>
        </label>
        <button className="co-guide" type="button" onClick={()=>show(!visible)}>
          {visible?<EyeOff/>:<Eye/>}{visible?"Masquer":"Afficher"} le mot de passe
        </button>
        {error&&<p role="alert">{error}</p>}
        <button className="co-btn" disabled={busy}>{busy?"Connexion…":"Accéder à l’administration"}</button>
      </form>
      {installButton}
    </div>
  </main>
}
