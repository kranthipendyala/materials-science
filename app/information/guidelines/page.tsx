import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';
import { withBase } from '@/lib/basePath';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'guidelines',
    canonical: '/information/guidelines',
    fallbackTitle: 'Guidelines',
    fallbackDescription: 'Conference guidelines for registration, speakers, posters, and virtual presentations.',
  });
}

export default async function GuidelinesPage() {
  const data = await getInformationPages();
  const page = data?.pages?.find((p) => p.page_url === 'guidelines');

  return (
    <>
      <PageBanner
        title="Guidelines"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Guidelines' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">

              <div className="r-mid-box p-20">
                <div className="row">
                  <div className="col-md-12">
                    {page?.page_description ? (
                      <div
                        style={{ textAlign: 'justify' }}
                        suppressHydrationWarning
                        dangerouslySetInnerHTML={{ __html: page.page_description }}
                      />
                    ) : (<>
                    <p style={{ textAlign: 'justify' }}><strong>Registration:</strong></p>

                    <ul>
                      <li style={{ textAlign: 'justify' }}>Conference Registrations starts @08:00 AM on <strong>March 18, 2027&nbsp;</strong>at&nbsp;<strong>Village Hotel Changi, Singapore</strong>.&nbsp;The exact name of the conference room is published in the final program.</li>
                      <li style={{ textAlign: 'justify' }}>During the conference, the registration desk will be opened from 8 AM onwards.</li>
                      <li style={{ textAlign: 'justify' }}>At the registration desk you will receive your conference kit which includes name tag, program booklet.</li>
                      <li style={{ textAlign: 'justify' }}>At the desk conference onsite coordinators will be able to answer your questions at all times.</li>
                      <li style={{ textAlign: 'justify' }}>At the registration desk you will receive vouchers for lunch, please hand your vouchers to the restaurant staff when getting your lunch.</li>
                    </ul>

                    <p style={{ textAlign: 'justify' }}><strong>Speaker Guidelines:</strong></p>

                    <ul>
                      <li style={{ textAlign: 'justify' }}>Please be informed that there may be slight changes in the program for any reason. So please be available in the meeting room from conference start time on day of your presentation.</li>
                      <li style={{ textAlign: 'justify' }}>Each speaker will have 20-25 minutes for presentation. Please plan your talk for 17-19 minutes to allow for introduction and questions. In order to stay in track of time, please ensure that you start and end your presentation on the times indicated in the schedule.</li>
                      <li style={{ textAlign: 'justify' }}>The working language of the conference is&nbsp;English.</li>
                      <li style={{ textAlign: 'justify' }}>Presentation should be submitted in PDF or PPT Format. Be sure your visuals are clear and very legible.&nbsp;</li>
                      <li style={{ textAlign: 'justify' }}>Submit your presentation slides 15 days before the conference and also bring a copy with you on flash drive or storage device to the event.</li>
                      <li style={{ textAlign: 'justify' }}>Please check and make sure that your presentations are working properly before the session starts.</li>
                      <li style={{ textAlign: 'justify' }}>The meeting room is equipped with digital projector, screen, laptop, slider with pointer, cordless mike, desktop mike, basic sound system.</li>
                      <li style={{ textAlign: 'justify' }}>Taking the timelines and technical set up into consideration, using personal laptops are not recommended unless under unavoidable conditions.</li>
                      <li style={{ textAlign: 'justify' }}>Users of Windows/PC should assure compatibility of their presentation with the MAC system used at the lectern.</li>
                    </ul>

                    <p style={{ textAlign: 'justify' }}><strong>Poster Guidelines:</strong></p>

                    <ul>
                      <li style={{ textAlign: 'justify' }}>All posters will be allotted with a poster number in final program. Presenters must locate their assigned poster display, which will be numbered, and hang their poster 1 hour before the poster session starts. Pasting or Hanging materials will be provided.</li>
                      <li style={{ textAlign: 'justify' }}><strong>Poster Dimensions</strong>: The display area for each poster on the poster board is 1 m wide by 1 m high.</li>
                      <li style={{ textAlign: 'justify' }}>All posters should be prepared in advance and brought to the conference by the presenters.</li>
                      <li style={{ textAlign: 'justify' }}>On-site printing is NOT facilitated; it should be done in advance by the presenter.</li>
                      <li style={{ textAlign: 'justify' }}>Presenters are asked to be available at their posters during the full poster session to discuss their posters with interested viewers.</li>
                      <li style={{ textAlign: 'justify' }}>You need to&nbsp;collect your poster by end of the day; we dispose the posters left behind.</li>
                    </ul>

                    <p style={{ textAlign: 'justify' }}><strong>Virtual Presentation Guidelines:</strong></p>

                    <ul>
                      <li style={{ textAlign: 'justify' }}>Virtual Presentation allows participants to present conveniently from their home or work without travelling.</li>
                      <li style={{ textAlign: 'justify' }}>Registered participants will receive the meeting invite with personalized user ID for webinar access few days before the event.</li>
                      <li style={{ textAlign: 'justify' }}>Please join the meeting 30 minutes early, to minimize last minute technical issues.</li>
                      <li style={{ textAlign: 'justify' }}>Each speaker will have 20-25 minutes for Oral presentation and 10-15 minutes for Poster presentation.&nbsp;</li>
                      <li style={{ textAlign: 'justify' }}>Please plan your talk 3 to 4 minutes less than the allotted time to allow for introduction&nbsp;and Q&amp;A session at the end of your talk.&nbsp;In order to stay in track of time, please ensure that you start and end your presentation on the times indicated in the program.</li>
                      <li style={{ textAlign: 'justify' }}>If you are a presenter, be ready with your presentation slides open in your device when the meeting starts. You can share that document while sharing your screen.</li>
                      <li style={{ textAlign: 'justify' }}>If you would like to send the recorded presentation instead of attending and presenting online, we recommend you to send the recorded files along with power point presentation before 10 days of event start date.</li>
                    </ul>

                    <p style={{ textAlign: 'justify' }}><strong>Certification:</strong></p>

                    <ul>
                      <li style={{ textAlign: 'justify' }}>All the attendees will be provided with delegate certificate signed by the organizing committee members. Name and affiliation on the certificates will be printed on certificates as per our records, for any changes or requests regarding the certification— please contact us before one month of the conference.</li>
                      <li style={{ textAlign: 'justify' }}>Certificates will be provided during the session or after completion of the session, so please make sure to be present until the session ends.</li>
                      <li style={{ textAlign: 'justify' }}>E-certificate will be sent through email in 2-3 working days after the completion of the conference.</li>
                      <li style={{ textAlign: 'justify' }}>Co-authors not attending the conference will not receive the certificate.</li>
                    </ul>

                    </>)}

                    <div className="row m-t-40">
                      <div className="text-center">
                        <div className="center">
                          <a href={withBase("/submit-abstract")} className="btn btn-outline btn-success btn-reveal m-r-10"><span>Submit Abstract</span><i className="fa fa-arrow-right"></i></a>
                          <a href={withBase("/register")} className="btn btn-reveal"><span>Register Now</span><i className="fa fa-arrow-right"></i></a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/guidelines" title="Guidelines" breadcrumbTitle="Guidelines" />
    </>
  );
}
