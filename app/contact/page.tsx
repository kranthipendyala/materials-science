import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import ContactFormClient from '@/components/ContactFormClient';
import { getFormIds, getConferenceData } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'contact',
    canonical: '/contact',
    fallbackTitle: 'Contact',
    fallbackDescription: 'Contact the conference team for general queries, program enquiry, finance, and conference secretariat information.',
  });
}

export default async function Contact() {
  const [{ pcId, conferenceId }, conf] = await Promise.all([getFormIds(), getConferenceData()]);
  const ci = conf?.contact_information;
  const contactDetails = {
    general_queries: { email: ci?.general_queries?.email || '', phone: ci?.general_queries?.phone || '' },
    program_enquiry: { email: ci?.program_enquiry?.email || '', whatsapp: ci?.program_enquiry?.whatsapp || '' },
    finance: { email: ci?.finance?.email || '', phone: ci?.finance?.phone || '', extension: ci?.finance?.extension || '' },
    conference_secretariat: { email: ci?.conference_secretariat?.email || '', phone: ci?.conference_secretariat?.phone || '', extension: ci?.conference_secretariat?.extension || '' },
    organizer: { email: ci?.organizer?.email || '', phone: ci?.organizer?.phone || '', extension: ci?.organizer?.extension || '' },
  };

  return (
    <>
      <PageBanner
        title="Contact"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Contact', href: '/contact' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9 border-left">

              <div className="row">
                <div className="col-md-12">

                  <h3 className="text-b-color text-center"> &ldquo;DIDN&rsquo;T FIND WHAT YOU WERE LOOKING FOR?&rdquo; </h3>

                  <div className="row">

                    <div className="col-md-6 col-sm-6 col-xs-12">
                      <div className="contact-box">
                        <div className="contact-heading"><p> General Queries </p></div>
                        <div className="contact-text">
                          <p>Email: <a href={`mailto:${contactDetails.general_queries.email}`} title="General Queries"> {contactDetails.general_queries.email}</a></p>
                          <p>Phone: {contactDetails.general_queries.phone}</p>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6 col-sm-6 col-xs-12">
                      <div className="contact-box">
                        <div className="contact-heading"><p> Program Enquiry </p></div>
                        <div className="contact-text">
                          <p>Email: <a href={`mailto:${contactDetails.program_enquiry.email}`} title="Program Enquiry"> {contactDetails.program_enquiry.email}</a></p>
                          <p>Whatsapp: {contactDetails.program_enquiry.whatsapp}</p>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6 col-sm-6 col-xs-12">
                      <div className="contact-box">
                        <div className="contact-heading"><p> Finance </p></div>
                        <div className="contact-text">
                          <p>Email: <a href={`mailto:${contactDetails.finance.email}`} title="Finance"> {contactDetails.finance.email}</a></p>
                          <p>Phone: {contactDetails.finance.phone}{contactDetails.finance.extension ? ` ext.${contactDetails.finance.extension}` : ''}</p>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6 col-sm-6 col-xs-12">
                      <div className="contact-box">
                        <div className="contact-heading"><p> Organizer </p></div>
                        <div className="contact-text">
                          <p>Email: <a href={`mailto:${contactDetails.organizer.email}`} title="Organizer"> {contactDetails.organizer.email}</a></p>
                          <p>Phone: {contactDetails.organizer.phone}{contactDetails.organizer.extension ? ` ext.${contactDetails.organizer.extension}` : ''}</p>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6 col-sm-6 col-xs-12">
                      <div className="contact-box">
                        <div className="contact-heading"><p> Conference Secretariat </p></div>
                        <div className="contact-text">
                          <p>Email: <a href={`mailto:${contactDetails.conference_secretariat.email}`} title="Conference Secretariat"> {contactDetails.conference_secretariat.email}</a></p>
                          <p>Phone: {contactDetails.conference_secretariat.phone}{contactDetails.conference_secretariat.extension ? ` ext.${contactDetails.conference_secretariat.extension}` : ''}</p>
                        </div>
                      </div>
                    </div>

                  </div>

                  <div className="p-20 form-box" style={{ background: '#FFF' }}>
                    <h3 className="text-b-color m-b-20">Please fill the form below for further queries</h3>
                    <ContactFormClient pcId={pcId} conferenceId={conferenceId} />
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/contact" title="Contact" breadcrumbTitle="Contact" />
    </>
  );
}
