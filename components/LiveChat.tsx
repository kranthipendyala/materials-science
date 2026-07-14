"use client";

import { useEffect } from "react";

/**
 * Renders the active live-chat provider's embed code (Tidio, MyLiveChat, …).
 * The raw HTML comes from the CMS `live_chat.embed_code` and may contain
 * external and/or inline <script> tags. Scripts inserted via innerHTML do
 * not execute, so we parse the markup and recreate each <script> element so
 * the browser runs it; any non-script nodes are appended as-is.
 *
 * Chat widgets are meant to live for the whole page session, so injection is
 * guarded to run exactly once per page load (survives React Strict Mode's
 * double-effect in dev) and is deliberately NOT torn down on unmount.
 */
let injected = false;

export default function LiveChat({ embedCode }: { embedCode: string }) {
  useEffect(() => {
    if (!embedCode || injected) return;
    if (document.querySelector("[data-live-chat]")) return;
    injected = true;

    const tpl = document.createElement("template");
    tpl.innerHTML = embedCode.trim();

    tpl.content.childNodes.forEach((node) => {
      if (node.nodeName === "SCRIPT") {
        const src = node as HTMLScriptElement;
        const script = document.createElement("script");
        for (const attr of Array.from(src.attributes)) {
          script.setAttribute(attr.name, attr.value);
        }
        script.text = src.text;
        script.setAttribute("data-live-chat", "");
        document.body.appendChild(script);
      } else {
        document.body.appendChild(node.cloneNode(true));
      }
    });
  }, [embedCode]);

  return null;
}
