import type { Metadata } from 'next';
import { getPastEvents, getConferenceData } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';
import { site } from '@/content/site';

type Props = { params: Promise<{ year: string }> };

function parseDDMMYYYY(s: string): Date | null {
  if (!s) return null;
  const parts = s.split('-');
  if (parts.length !== 3) return null;
  const d = parts[0].length === 4
    ? new Date(`${parts[0]}-${parts[1]}-${parts[2]}T00:00:00`)
    : new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateRange(startDt: string, endDt: string): string {
  const start = parseDDMMYYYY(startDt);
  if (!start) return startDt;
  const monthLong = start.toLocaleDateString('en-US', { month: 'long' });
  const startDay = String(start.getDate()).padStart(2, '0');
  const year = start.getFullYear();
  const end = parseDDMMYYYY(endDt);
  const days = end && end.getDate() !== start.getDate()
    ? `${startDay}-${String(end.getDate()).padStart(2, '0')}`
    : startDay;
  return `${monthLong} ${days}, ${year}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  if (!/^\d{4}$/.test(year)) {
    return buildMetadata({ title: 'Not Found', description: '', canonical: `/${year}` });
  }
  const [events, conf] = await Promise.all([
    getPastEvents().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const event = events?.find((e) => e.conf_year === year);
  const eventTitle = event ? `${event.prefix_title}${event.main_title}` : `${year} Edition`;
  const location = event
    ? Array.from(new Set([event.city_name, event.country_name].filter(Boolean))).join(', ')
    : '';
  const dateLocation = event
    ? `${formatDateRange(event.start_dt, event.end_dt)}, ${location}`
    : year;

  return buildMetadata({
    title: `${year} Edition | Past Event | ${site.acronym} Series`,
    description: `${eventTitle} - ${dateLocation}.`,
    canonical: `/${year}`,
    schemaCode: conf?.schema_code,
  });
}

export { default } from '../past-events-2025/page';
