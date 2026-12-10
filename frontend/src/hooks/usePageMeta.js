import { useEffect } from "react";
import { NOT_FOUND_META, PAGE_META, SITE_URL } from "../config/pageMeta";

// Busca la etiqueta en <head> y, si no está, la crea.
const headTag = (selector, tag, attributes) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement(tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    document.head.append(element);
  }
  return element;
};

const setMeta = (attribute, key, content) =>
  headTag(`meta[${attribute}="${key}"]`, "meta", { [attribute]: key }).setAttribute("content", content);

const usePageMeta = (pathname) => {
  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const found = PAGE_META[path];
    const { title, description } = found ?? NOT_FOUND_META;

    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);

    // Una dirección inexistente no debe indexarse ni declararse como canónica.
    if (!found) {
      document.head.querySelector('link[rel="canonical"]')?.remove();
      setMeta("name", "robots", "noindex");
      return;
    }

    const url = `${SITE_URL}${path}`;
    document.head.querySelector('meta[name="robots"]')?.remove();
    headTag('link[rel="canonical"]', "link", { rel: "canonical" }).setAttribute("href", url);
    setMeta("property", "og:url", url);
  }, [pathname]);
};

export default usePageMeta;
