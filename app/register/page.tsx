import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import RegisterFormClient from '@/components/RegisterFormClient';
import HideFooter from '@/components/HideFooter';
import { getConferenceData, getRegistrationPrices, getInformationPages } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'register',
    canonical: '/register',
    fallbackTitle: 'Online Registration',
    fallbackDescription: 'Register for the International Conference on Materials Science and Engineering — view pricing, accommodation, and complete your registration online.',
  });
}

function formatDateLabel(date: Date): string {
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? "st" :
    day % 10 === 2 && day !== 12 ? "nd" :
    day % 10 === 3 && day !== 13 ? "rd" : "th";
  const month = date.toLocaleString("en-US", { month: "long" });
  return `${day}${suffix} ${month} ${date.getFullYear()}`;
}

function formatDateValue(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${date.getFullYear()}`;
}

function generateDateRange(startIso: string, endIso: string): { value: string; label: string }[] {
  const dates: { value: string; label: string }[] = [];
  const start = new Date(startIso + "T00:00:00");
  const end = new Date(endIso + "T00:00:00");
  const current = new Date(start);
  while (current <= end) {
    dates.push({ value: formatDateValue(current), label: formatDateLabel(current) });
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

export default async function RegisterPage() {
  const [conf, regPrices, infoPages] = await Promise.all([
    getConferenceData(),
    getRegistrationPrices(),
    getInformationPages(),
  ]);

  const latest = conf?.conferences?.find((c) => c.is_latest);
  const pcId = conf?.pc_id ?? 226;
  const conferenceId = latest?.conference_id ?? 0;

  // Build pricing table from CMS
  const deadlines = regPrices?.prices ?? [];
  const catPrices = deadlines[0]?.cat_prices ?? [];
  const pricingTypes = catPrices.map((cat) => ({
    id: `${deadlines[0]?.subcat_id ?? 0}_${cat.cat_id}`,
    label: cat.cat_title,
    prices: deadlines.map((d) => {
      const match = d.cat_prices.find((c) => c.cat_id === cat.cat_id);
      return `$${match?.price ?? "0"}`;
    }),
  }));

  const pricingTable = {
    deadlines: deadlines.map((d) => ({
      title: d.deadline_title,
      shortDesc: d.deadline_short_desc,
      deadlineDate: d.deadline_date,
    })),
    types: pricingTypes,
  };

  // Build accommodation options from API; fallback defaults when null
  const accom = regPrices?.accommodation;
  const accommodation: { value: string; label: string; price: number }[] = [];
  if (accom) {
    if (accom.single_status === 1 && accom.single) {
      accommodation.push({ value: "single", label: `Single Occupancy - $${parseFloat(accom.single).toFixed(0)}`, price: parseFloat(accom.single) });
    }
    if (accom.doubl_status === 1 && accom.doubl) {
      accommodation.push({ value: "double", label: `Double Occupancy - $${parseFloat(accom.doubl).toFixed(0)}`, price: parseFloat(accom.doubl) });
    }
    if (accom.tri_status === 1 && accom.tri) {
      accommodation.push({ value: "triple", label: `Triple Occupancy - $${parseFloat(accom.tri).toFixed(0)}`, price: parseFloat(accom.tri) });
    }
  }
  if (accommodation.length === 0) {
    accommodation.push(
      { value: "single", label: "Single Occupancy - $220", price: 220 },
      { value: "double", label: "Double Occupancy - $250", price: 250 },
      { value: "triple", label: "Triple Occupancy - $280", price: 280 },
    );
  }

  const accompanyingPrice = accom?.accompanying ? parseFloat(accom.accompanying) : 200;
  const conferenceShortName = regPrices?.conference_shortname ?? "materials";

  const discounts = (regPrices?.discounts ?? [])
    .filter((d) => !d.used_dt)
    .map((d) => ({
      id: d.id,
      email: d.email.toLowerCase(),
      percRegister: d.perc_register ? Number(d.perc_register) : 0,
      percAccom: d.perc_accom ? Number(d.perc_accom) : 0,
      customAmount: d.custom_amount ? Number(d.custom_amount) : 0,
    }));

  // Build check-in/check-out date options
  const confDate = infoPages?.conference_date;
  const checkInStart = confDate?.check_in_dt ?? "2027-03-13";
  const checkOutEnd = confDate?.check_out_dt ?? "2027-03-19";

  const checkOutEndDate = new Date(checkOutEnd + "T00:00:00");
  const checkInEndDate = new Date(checkOutEndDate);
  checkInEndDate.setDate(checkInEndDate.getDate() - 2);
  const checkinDates = generateDateRange(checkInStart, checkInEndDate.toISOString().slice(0, 10));

  const checkInStartDate = new Date(checkInStart + "T00:00:00");
  const checkOutStartDate = new Date(checkInStartDate);
  checkOutStartDate.setDate(checkOutStartDate.getDate() + 2);
  const checkoutDates = generateDateRange(checkOutStartDate.toISOString().slice(0, 10), checkOutEnd);

  return (
    <>
      <HideFooter />
      <PageBanner
        title="Online Registration"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Online Registration' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <RegisterFormClient
            pcId={pcId}
            conferenceId={conferenceId}
            conferenceShortName={conferenceShortName}
            pricingTable={pricingTable}
            accommodation={accommodation}
            checkinDates={checkinDates}
            checkoutDates={checkoutDates}
            accompanyingPrice={accompanyingPrice}
            pageDescription={infoPages?.pages?.find((p) => p.page_url === 'register')?.page_description ?? ''}
            discounts={discounts}
          />
        </div>
      </section>
      <PageJsonLd pathname="/register" title="Online Registration" breadcrumbTitle="Register" />
    </>
  );
}
