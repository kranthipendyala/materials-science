import { permanentRedirect } from 'next/navigation';

// There is no page deeper than /speakers/{year}. Any extra path segments
// (e.g. /speakers/2027/sds) would otherwise 404 at the routing layer, so this
// catch-all sends them back to the speakers index. [...rest] requires at least
// one extra segment, so /speakers/{year} still hits [year]/page.tsx.
//
// 308 (not 307): no page will ever exist at this depth, so the redirect is
// permanent by construction — Google should consolidate rather than keep
// recrawling the dead URL.
export default async function SpeakersCatchAll() {
  permanentRedirect('/speakers');
}
