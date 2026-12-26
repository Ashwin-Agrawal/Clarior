import { useEffect } from 'react';

export default function useSEO(titleOrObj, description, keywords) {
  const isObj = titleOrObj && typeof titleOrObj === 'object';
  const title = isObj ? titleOrObj.title : titleOrObj;
  const desc = isObj ? titleOrObj.description : description;
  const kw = isObj ? titleOrObj.keywords : keywords;
  const canonical = isObj ? titleOrObj.canonical : undefined;

  useEffect(() => {
    document.title = title ? `${title} | Clarior` : 'Clarior - Your Mentorship Journey';

    const upsertMeta = (name, content) => {
      if (!content) return;
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (tag) {
        tag.setAttribute('content', content);
      } else {
        tag = document.createElement('meta');
        tag.name = name;
        tag.content = content;
        document.head.appendChild(tag);
      }
    };

    upsertMeta('description', desc);
    upsertMeta('keywords', kw);

    if (canonical) {
      let link = document.querySelector('link[rel="canonical"]');
      if (link) {
        link.setAttribute('href', canonical);
      } else {
        link = document.createElement('link');
        link.rel = 'canonical';
        link.href = canonical;
        document.head.appendChild(link);
      }
    }
  }, [title, desc, kw, canonical]);
}
