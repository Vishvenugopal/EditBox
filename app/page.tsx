"use client";
import {useEffect} from "react";
export default function Page(){
  useEffect(() => {
    const script = document.createElement("script");
    script.type = "module";
    script.src = "/studio.js";
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, []);
  return <main id="app"></main>
}
