"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Dock } from "./mobile-nav";
import { Footer } from "./footer";

export function FooterWrapper() {
  const pathname = usePathname();
  useEffect(()=>{
    if(localStorage.getItem("urban-maghreb-theme")==="dark")document.documentElement.dataset.theme="dark";
  },[]);

  if (!pathname) {
    return null;
  }

  if (pathname.startsWith("/coin")) {
    return null;
  }

  const normalized = pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
  const showMobileFooter = ["/", "/contact", "/faq", "/cgv", "/mentions-legales", "/politique-confidentialite"].includes(normalized);
  return <><div className={showMobileFooter ? undefined : "footer-desktop-only"}><Footer/></div><Dock/></>;
}
